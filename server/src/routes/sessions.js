const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');
const suspensionCheck = require('../middleware/suspensionCheck');
const { scoreFounder } = require('../lib/matchScore');
const { hasPendingReviews } = require('../lib/reviews');
const {
  createInvites,
  acceptInvite,
  declineInvite,
  getLiveQueue,
  getFounderView,
  processExpiredInvites,
} = require('../lib/sessionInvites');

const investorAuth = [auth, suspensionCheck];
const founderAuth  = [auth, suspensionCheck];

// ── POST /api/sessions — investor starts a session ────────────────
router.post('/', investorAuth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Only investors can start sessions' });

  const { meetings_today, filter_niche, filter_stages, filter_min_budget, filter_max_budget } = req.body;
  const count = parseInt(meetings_today, 10);
  if (!count || count < 1 || count > 30)
    return res.status(400).json({ error: 'meetings_today must be between 1 and 30' });

  try {
    // Block if investor has outstanding reviews
    const locked = await hasPendingReviews(req.user.id);
    if (locked) return res.status(403).json({
      error: 'You have pending reviews to submit before starting a new session.',
      locked: true,
    });

    const invRes = await db.query(
      'SELECT * FROM investor_profiles WHERE user_id = $1', [req.user.id]
    );
    if (!invRes.rows.length)
      return res.status(400).json({ error: 'Complete your investor profile first' });

    const investorProfile = invRes.rows[0];
    if (investorProfile.verification_status !== 'verified')
      return res.status(403).json({
        error: `Account must be verified. Current status: ${investorProfile.verification_status}`,
      });

    // Cancel any existing active session
    await db.query(
      `UPDATE sessions SET status='cancelled', updated_at=NOW()
       WHERE investor_id=$1 AND status='active'`,
      [investorProfile.id]
    );

    // Create session
    const { rows: [session] } = await db.query(
      `INSERT INTO sessions
         (investor_id, meetings_today, filter_niche, filter_stages,
          filter_min_budget, filter_max_budget)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        investorProfile.id, count,
        filter_niche || null,
        filter_stages?.length ? filter_stages : null,
        filter_min_budget || null,
        filter_max_budget || null,
      ]
    );

    // ── Run match algorithm across ALL non-suspended founders ──
    const { rows: allFounders } = await db.query(
      `SELECT sp.*, u.email AS founder_email, u.id AS user_id
       FROM startup_profiles sp
       JOIN users u ON sp.user_id = u.id
       WHERE (sp.suspended_until IS NULL OR sp.suspended_until <= NOW())`
    );

    // Score and rank every founder
    const scored = allFounders
      .map((f) => {
        const { total, breakdown } = scoreFounder(f, investorProfile, session);
        return { ...f, match_score: total, score_breakdown: breakdown };
      })
      .sort((a, b) => b.match_score - a.match_score)
      .map((f, idx) => ({ ...f, rank: idx + 1 }));

    // Persist full ranked list for backfill
    const rankedList = scored.map((f) => ({
      user_id: f.user_id,
      score:   f.match_score,
      rank:    f.rank,
    }));

    await db.query(
      `UPDATE sessions
       SET ranked_founder_ids=$1, invite_cursor=$2, matched_founder_ids=$3, updated_at=NOW()
       WHERE id=$4`,
      [
        JSON.stringify(rankedList),
        count, // cursor starts after the initial batch
        JSON.stringify(scored.slice(0, count).map((f) => f.user_id)),
        session.id,
      ]
    );

    // Invite the top-N founders
    const topFounders = scored.slice(0, count);
    await createInvites(session.id, topFounders, investorProfile.name || 'An investor');

    const sessionOut = { ...session, invite_cursor: count, ranked_founder_ids: rankedList };
    res.status(201).json({
      id:           session.id,   // top-level for easy client access
      session:      sessionOut,
      matched_count: topFounders.length,
      top_match: topFounders[0]
        ? { name: topFounders[0].name, score: topFounders[0].match_score }
        : null,
    });
  } catch (err) {
    console.error('[SESSION CREATE ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/sessions/active ──────────────────────────────────────
router.get('/active', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Investors only' });
  try {
    const { rows } = await db.query(
      `SELECT s.* FROM sessions s
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE ip.user_id=$1 AND s.status='active'
       ORDER BY s.created_at DESC LIMIT 1`,
      [req.user.id]
    );
    res.json(rows[0] || null);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/sessions/my-pitch — founder's active accepted invite ──
router.get('/my-pitch', auth, async (req, res) => {
  if (req.user.role !== 'startup')
    return res.status(403).json({ error: 'Founders only' });
  try {
    const { rows } = await db.query(
      `SELECT si.id AS invite_id, si.session_id, si.queue_position,
              ip.name AS investor_name
       FROM session_invites si
       JOIN sessions s ON si.session_id = s.id
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE si.founder_user_id = $1
         AND si.status = 'accepted'
         AND s.status = 'active'
       ORDER BY si.created_at DESC
       LIMIT 1`,
      [req.user.id]
    );
    res.json(rows[0] || null);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/sessions/:id/live-queue — investor's live queue ──────
router.get('/:id/live-queue', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Investors only' });
  try {
    // Verify session belongs to this investor
    const { rows: [session] } = await db.query(
      `SELECT s.* FROM sessions s
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE s.id=$1 AND ip.user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const queueData = await getLiveQueue(req.params.id);
    res.json({ session, ...queueData });
  } catch (err) {
    console.error('[LIVE QUEUE ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/sessions/:id/queue — legacy alias kept for compat ────
router.get('/:id/queue', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Investors only' });
  try {
    const { rows: [session] } = await db.query(
      `SELECT s.* FROM sessions s
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE s.id=$1 AND ip.user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!session) return res.status(404).json({ error: 'Session not found' });
    const queueData = await getLiveQueue(req.params.id);
    // Reshape to match old client expectations
    res.json({ session, founders: queueData.queue, remaining: session.meetings_today - (session.meetings_completed || 0) });
  } catch (err) {
    console.error('[SESSION QUEUE ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── POST /api/sessions/:id/invites/:inviteId/respond — founder ────
router.post('/:id/invites/:inviteId/respond', founderAuth, async (req, res) => {
  if (req.user.role !== 'startup')
    return res.status(403).json({ error: 'Only founders can respond to invites' });

  const { response } = req.body; // 'accepted' | 'declined'
  if (!['accepted', 'declined'].includes(response))
    return res.status(400).json({ error: "response must be 'accepted' or 'declined'" });

  try {
    if (response === 'accepted') {
      // Block if founder has outstanding reviews
      const locked = await hasPendingReviews(req.user.id);
      if (locked) return res.status(403).json({
        error: 'You have pending reviews to submit before joining a new session.',
        locked: true,
      });
      const result = await acceptInvite(req.params.inviteId, req.user.id);
      res.json(result);
    } else {
      const result = await declineInvite(req.params.inviteId, req.user.id);
      res.json(result);
    }
  } catch (err) {
    const status = err.status || 500;
    console.error('[INVITE RESPOND ERROR]', err.message);
    res.status(status).json({ error: err.message });
  }
});

// ── GET /api/sessions/:id/founder-view — queue visible to founder ─
router.get('/:id/founder-view', founderAuth, async (req, res) => {
  if (req.user.role !== 'startup')
    return res.status(403).json({ error: 'Founders only' });
  try {
    // Verify this founder has an accepted invite for this session
    const { rows: [invite] } = await db.query(
      `SELECT id FROM session_invites
       WHERE session_id=$1 AND founder_user_id=$2 AND status='accepted'`,
      [req.params.id, req.user.id]
    );
    if (!invite) return res.status(403).json({ error: 'No accepted invite for this session' });

    const view = await getFounderView(req.params.id, req.user.id);

    // Also return investor name + session info
    const { rows: [session] } = await db.query(
      `SELECT s.id, s.meetings_today, s.meetings_completed, ip.name AS investor_name
       FROM sessions s JOIN investor_profiles ip ON s.investor_id=ip.id
       WHERE s.id=$1`,
      [req.params.id]
    );

    res.json({ session, ...view });
  } catch (err) {
    console.error('[FOUNDER VIEW ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/sessions/:id/invites/:inviteId/room — founder gets video token ──
router.get('/:id/invites/:inviteId/room', auth, async (req, res) => {
  if (req.user.role !== 'startup')
    return res.status(403).json({ error: 'Founders only' });
  try {
    const { rows: [invite] } = await db.query(
      `SELECT si.video_room_name, si.video_room_url, si.video_started_at, si.video_ended_at,
              ip.name AS investor_name
       FROM session_invites si
       JOIN sessions s ON si.session_id = s.id
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE si.id = $1 AND si.session_id = $2 AND si.founder_user_id = $3`,
      [req.params.inviteId, req.params.id, req.user.id]
    );
    if (!invite) return res.status(404).json({ error: 'Invite not found' });
    if (!invite.video_room_name) return res.status(404).json({ error: 'Room not started yet' });
    if (invite.video_ended_at) return res.status(410).json({ error: 'Call has ended' });

    const { createToken } = require('../lib/daily');
    const sp = await db.query(`SELECT name FROM startup_profiles WHERE user_id=$1`, [req.user.id]);
    const founderName = sp.rows[0]?.name || 'Founder';
    const token = await createToken(invite.video_room_name, founderName, false);

    res.json({ room_url: invite.video_room_url, token, investor_name: invite.investor_name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PATCH /api/sessions/:id/cancel ────────────────────────────────
router.patch('/:id/cancel', auth, async (req, res) => {
  const { getIO } = require('../socket');
  try {
    const { rows } = await db.query(
      `UPDATE sessions SET status='cancelled', updated_at=NOW()
       WHERE id=$1
         AND investor_id=(SELECT id FROM investor_profiles WHERE user_id=$2)
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Session not found' });

    // Notify all pending/accepted founders that the session is over
    const { rows: affected } = await db.query(
      `UPDATE session_invites
       SET status='stopped', video_ended_at=NOW()
       WHERE session_id=$1 AND status IN ('pending','accepted')
       RETURNING founder_user_id, id AS invite_id`,
      [req.params.id]
    );

    const io = getIO();
    affected.forEach(({ founder_user_id, invite_id }) => {
      io.to(`user:${founder_user_id}`).emit('pitch:session_stopped', {
        session_id: req.params.id,
        invite_id,
        message: 'The investor has ended the session for today.',
      });
    });

    res.json(rows[0]);
  } catch (err) {
    console.error('[CANCEL SESSION ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
