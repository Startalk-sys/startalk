/**
 * reviews.js — post-session review logic
 *
 * Lock mechanism: after every completed pitch both parties get a row in
 * pending_reviews. Those rows block starting/receiving sessions until
 * the review is submitted. Submitting deletes the pending_reviews row
 * and recalculates the reviewee's cumulative score on their profile.
 */

const db = require('../db');

// ── Phase 6 filter hook ───────────────────────────────────────────
// Replace this stub with the real filter when Phase 6 is built.
// Returns { clean: bool, reason: string|null }
async function moderateComment(text) {
  if (!text) return { clean: true, reason: null };
  // Phase 6 will implement actual content moderation here
  return { clean: true, reason: null };
}

// ── Called by video.js after each pitch ends ──────────────────────
// Creates pending_review rows for both parties.
async function createPendingReviews(sessionId, inviteId, investorUserId, founderUserId) {
  await db.query(
    `INSERT INTO pending_reviews (session_id, invite_id, user_id)
     VALUES ($1,$2,$3), ($1,$2,$4)
     ON CONFLICT (invite_id, user_id) DO NOTHING`,
    [sessionId, inviteId, investorUserId, founderUserId]
  );
}

// ── Check if a user has any outstanding reviews ───────────────────
async function hasPendingReviews(userId) {
  const { rows } = await db.query(
    `SELECT id FROM pending_reviews WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  return rows.length > 0;
}

// ── Get all pending reviews for a user (for the review page) ─────
async function getPendingReviews(userId) {
  const { rows } = await db.query(
    `SELECT
       pr.id          AS pending_id,
       pr.invite_id,
       pr.session_id,
       si.investor_decision,
       si.video_started_at,
       -- the other party's info
       CASE WHEN pr.user_id = u_inv.id
            THEN u_fnd.id   ELSE u_inv.id   END AS reviewee_id,
       CASE WHEN pr.user_id = u_inv.id
            THEN sp.name    ELSE ip.name    END AS reviewee_name,
       CASE WHEN pr.user_id = u_inv.id
            THEN 'startup'  ELSE 'investor' END AS reviewee_role,
       -- reviewer's role
       CASE WHEN pr.user_id = u_inv.id
            THEN 'investor' ELSE 'startup'  END AS reviewer_role
     FROM pending_reviews pr
     JOIN session_invites si  ON si.id = pr.invite_id
     JOIN sessions s          ON s.id  = pr.session_id
     JOIN investor_profiles ip ON ip.id = s.investor_id
     JOIN users u_inv          ON u_inv.id = ip.user_id
     JOIN users u_fnd          ON u_fnd.id = si.founder_user_id
     LEFT JOIN startup_profiles sp ON sp.user_id = u_fnd.id
     WHERE pr.user_id = $1
     ORDER BY pr.created_at DESC`,
    [userId]
  );
  return rows;
}

// ── Submit a review ───────────────────────────────────────────────
async function submitReview(userId, inviteId, ratings, comment) {
  // 1. Verify pending review exists
  const { rows: [pending] } = await db.query(
    `SELECT pr.*, si.session_id,
            ip.user_id AS investor_user_id,
            si.founder_user_id
     FROM pending_reviews pr
     JOIN session_invites si ON si.id = pr.invite_id
     JOIN sessions s         ON s.id  = si.session_id
     JOIN investor_profiles ip ON ip.id = s.investor_id
     WHERE pr.user_id = $1 AND pr.invite_id = $2`,
    [userId, inviteId]
  );
  if (!pending) throw Object.assign(new Error('No pending review found'), { status: 404 });

  // 2. Determine reviewer role + reviewee
  const isInvestor  = userId === pending.investor_user_id;
  const revieweeId  = isInvestor ? pending.founder_user_id : pending.investor_user_id;
  const reviewerRole = isInvestor ? 'investor' : 'startup';

  // 3. Validate required star fields
  if (isInvestor) {
    const required = ['pitch_clarity','honesty','preparation','overall_founder'];
    for (const f of required) {
      if (!ratings[f] || ratings[f] < 1 || ratings[f] > 5)
        throw Object.assign(new Error(`${f} must be between 1 and 5`), { status: 400 });
    }
  } else {
    const required = ['punctuality','respectfulness','clarity_decision','overall_investor'];
    for (const f of required) {
      if (!ratings[f] || ratings[f] < 1 || ratings[f] > 5)
        throw Object.assign(new Error(`${f} must be between 1 and 5`), { status: 400 });
    }
  }

  // 4. Run comment through Phase 6 filter stub
  const { clean, reason } = await moderateComment(comment);
  const flagged = !clean;

  // 5. Insert review
  await db.query(
    `INSERT INTO session_reviews
       (session_id, invite_id, reviewer_id, reviewee_id, reviewer_role,
        pitch_clarity, honesty, preparation, overall_founder,
        punctuality, respectfulness, clarity_decision, overall_investor,
        comment, comment_flagged)
     VALUES ($1,$2,$3,$4,$5, $6,$7,$8,$9, $10,$11,$12,$13, $14,$15)
     ON CONFLICT (invite_id, reviewer_id) DO UPDATE
       SET pitch_clarity=$6, honesty=$7, preparation=$8, overall_founder=$9,
           punctuality=$10, respectfulness=$11, clarity_decision=$12, overall_investor=$13,
           comment=$14, comment_flagged=$15`,
    [
      pending.session_id, inviteId, userId, revieweeId, reviewerRole,
      ratings.pitch_clarity    || null,
      ratings.honesty          || null,
      ratings.preparation      || null,
      ratings.overall_founder  || null,
      ratings.punctuality      || null,
      ratings.respectfulness   || null,
      ratings.clarity_decision || null,
      ratings.overall_investor || null,
      comment || null,
      flagged,
    ]
  );

  // 6. Delete this pending review row
  await db.query(
    `DELETE FROM pending_reviews WHERE user_id=$1 AND invite_id=$2`,
    [userId, inviteId]
  );

  // 7. Recalculate reviewee's cumulative score
  await recalculateScore(revieweeId, reviewerRole === 'investor' ? 'startup' : 'investor');

  return { ok: true, flagged };
}

// ── Recalculate cumulative score on profile ───────────────────────
// Score = average of all "overall_*" ratings received, mapped to 0-100.
async function recalculateScore(userId, profileType) {
  let avgQuery;

  if (profileType === 'startup') {
    const { rows: [r] } = await db.query(
      `SELECT ROUND(AVG(overall_founder) * 20) AS score, COUNT(*) AS total
       FROM session_reviews
       WHERE reviewee_id = $1 AND overall_founder IS NOT NULL`,
      [userId]
    );
    if (r?.score != null) {
      await db.query(
        `UPDATE startup_profiles SET cumulative_score=$1, total_reviews=$2 WHERE user_id=$3`,
        [r.score, r.total, userId]
      ).catch(() => {});
    }
  } else {
    const { rows: [r] } = await db.query(
      `SELECT ROUND(AVG(overall_investor) * 20) AS score, COUNT(*) AS total
       FROM session_reviews
       WHERE reviewee_id = $1 AND overall_investor IS NOT NULL`,
      [userId]
    );
    if (r?.score != null) {
      await db.query(
        `UPDATE investor_profiles SET cumulative_score=$1, total_reviews=$2 WHERE user_id=$3`,
        [r.score, r.total, userId]
      ).catch(() => {});
    }
  }
}

module.exports = {
  createPendingReviews,
  hasPendingReviews,
  getPendingReviews,
  submitReview,
  recalculateScore,
};
