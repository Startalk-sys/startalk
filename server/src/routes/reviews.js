const router = require('express').Router();
const auth   = require('../middleware/auth');
const db     = require('../db');
const {
  getPendingReviews,
  submitReview,
  hasPendingReviews,
} = require('../lib/reviews');

// ── GET /api/reviews/received — reviews others wrote about me ────
router.get('/received', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT
         sr.id,
         sr.reviewer_role,
         sr.pitch_clarity, sr.honesty, sr.preparation, sr.overall_founder,
         sr.punctuality, sr.respectfulness, sr.clarity_decision, sr.overall_investor,
         sr.comment, sr.comment_flagged, sr.created_at,
         -- reviewer info
         CASE WHEN sr.reviewer_role = 'investor'
              THEN ip.name ELSE sp.name END AS reviewer_name,
         CASE WHEN sr.reviewer_role = 'investor'
              THEN ip.firm ELSE sp.industry END AS reviewer_detail
       FROM session_reviews sr
       JOIN users u_reviewer ON u_reviewer.id = sr.reviewer_id
       LEFT JOIN investor_profiles ip ON ip.user_id = u_reviewer.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u_reviewer.id
       WHERE sr.reviewee_id = $1 AND sr.comment_flagged = FALSE
       ORDER BY sr.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('[REVIEWS RECEIVED ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/reviews/given — reviews I wrote ─────────────────────
router.get('/given', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT
         sr.id,
         sr.reviewer_role,
         sr.pitch_clarity, sr.honesty, sr.preparation, sr.overall_founder,
         sr.punctuality, sr.respectfulness, sr.clarity_decision, sr.overall_investor,
         sr.comment, sr.created_at,
         -- reviewee info
         CASE WHEN sr.reviewer_role = 'investor'
              THEN sp.name ELSE ip.name END AS reviewee_name,
         CASE WHEN sr.reviewer_role = 'investor'
              THEN sp.industry ELSE ip.firm END AS reviewee_detail
       FROM session_reviews sr
       JOIN users u_reviewee ON u_reviewee.id = sr.reviewee_id
       LEFT JOIN investor_profiles ip ON ip.user_id = u_reviewee.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u_reviewee.id
       WHERE sr.reviewer_id = $1
       ORDER BY sr.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('[REVIEWS GIVEN ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/reviews/pending — reviews I still owe ───────────────
router.get('/pending', auth, async (req, res) => {
  try {
    const rows = await getPendingReviews(req.user.id);
    res.json(rows);
  } catch (err) {
    console.error('[REVIEWS PENDING ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/reviews/locked — am I locked? ───────────────────────
router.get('/locked', auth, async (req, res) => {
  try {
    const locked = await hasPendingReviews(req.user.id);
    res.json({ locked });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── POST /api/reviews/:inviteId — submit a review ────────────────
router.post('/:inviteId', auth, async (req, res) => {
  const { ratings, comment } = req.body;
  if (!ratings || typeof ratings !== 'object')
    return res.status(400).json({ error: 'ratings object required' });

  try {
    const result = await submitReview(req.user.id, req.params.inviteId, ratings, comment);
    res.json(result);
  } catch (err) {
    const status = err.status || 500;
    console.error('[REVIEW SUBMIT ERROR]', err.message);
    res.status(status).json({ error: err.message });
  }
});

module.exports = router;
