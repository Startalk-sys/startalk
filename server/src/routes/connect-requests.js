const router  = require('express').Router();
const auth    = require('../middleware/auth');
const db      = require('../db');
const { getIO } = require('../socket');

async function createNotification(userId, type, title, body, data = {}) {
  try {
    const { rows: [n] } = await db.query(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [userId, type, title, body, JSON.stringify(data)]
    );
    getIO().to(`user:${userId}`).emit('notification', n);
    return n;
  } catch (err) {
    console.error('[NOTIF CREATE]', err.message);
  }
}

async function senderName(userId) {
  const { rows: [r] } = await db.query(
    `SELECT COALESCE(ip.name, sp.name, np.name) AS name
     FROM users u
     LEFT JOIN investor_profiles ip ON ip.user_id = u.id
     LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
     LEFT JOIN newbie_profiles   np ON np.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );
  return r?.name || 'Someone';
}

// POST /api/connect-requests — send a request to an investor
router.post('/', auth, async (req, res) => {
  const { investor_user_id, startup_name, why, funding_stage, ask_amount } = req.body;
  if (!investor_user_id) return res.status(400).json({ error: 'investor_user_id required' });
  if (!startup_name?.trim()) return res.status(400).json({ error: 'startup_name required' });
  if (!why?.trim()) return res.status(400).json({ error: 'why required' });
  if (investor_user_id === req.user.id) return res.status(400).json({ error: 'Cannot send request to yourself' });

  // Verify target is actually an investor
  const { rows: [inv] } = await db.query(
    `SELECT u.id FROM users u
     JOIN investor_profiles ip ON ip.user_id = u.id
     WHERE u.id = $1 AND ip.verification_status = 'verified'`,
    [investor_user_id]
  );
  if (!inv) return res.status(404).json({ error: 'Investor not found or not verified' });

  try {
    const { rows: [req_] } = await db.query(
      `INSERT INTO connect_requests (sender_id, investor_id, startup_name, why, funding_stage, ask_amount)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (sender_id, investor_id) DO UPDATE
         SET startup_name=$3, why=$4, funding_stage=$5, ask_amount=$6, status='pending', created_at=NOW()
       RETURNING *`,
      [req.user.id, investor_user_id, startup_name.trim(), why.trim(), funding_stage?.trim() || null, ask_amount?.trim() || null]
    );

    const name = await senderName(req.user.id);
    await createNotification(
      investor_user_id,
      'connect_request_investor',
      `${name} wants to connect`,
      `Startup: ${startup_name.trim()}${funding_stage ? ` · ${funding_stage}` : ''}`,
      { connect_request_id: req_.id, sender_id: req.user.id }
    );

    res.status(201).json(req_);
  } catch (err) {
    console.error('[CONNECT REQ]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/connect-requests/sent — requests the current user sent
router.get('/sent', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT cr.*,
              COALESCE(ip.name) AS investor_name,
              ip.firm           AS investor_firm
       FROM connect_requests cr
       JOIN investor_profiles ip ON ip.user_id = cr.investor_id
       WHERE cr.sender_id = $1
       ORDER BY cr.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/connect-requests/incoming — investor only
router.get('/incoming', auth, async (req, res) => {
  if (req.user.role !== 'investor') return res.status(403).json({ error: 'Investors only' });
  try {
    const { rows } = await db.query(
      `SELECT cr.*,
              COALESCE(sp.name, np.name, u.email) AS sender_name,
              u.role AS sender_role,
              sp.industry  AS sender_industry,
              np.interests AS sender_interests
       FROM connect_requests cr
       JOIN users u ON u.id = cr.sender_id
       LEFT JOIN startup_profiles sp ON sp.user_id = cr.sender_id
       LEFT JOIN newbie_profiles  np ON np.user_id = cr.sender_id
       WHERE cr.investor_id = $1 AND cr.status = 'pending'
       ORDER BY cr.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/connect-requests/:id/accept — investor accepts
router.post('/:id/accept', auth, async (req, res) => {
  if (req.user.role !== 'investor') return res.status(403).json({ error: 'Investors only' });

  try {
    const { rows: [cr] } = await db.query(
      `SELECT * FROM connect_requests WHERE id=$1 AND investor_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!cr) return res.status(404).json({ error: 'Request not found' });
    if (cr.status !== 'pending') return res.status(400).json({ error: 'Request already handled' });

    // Find or create direct conversation
    const [a, b] = [cr.sender_id, req.user.id].sort();
    const { rows: [conv] } = await db.query(
      `INSERT INTO direct_conversations (user_a_id, user_b_id)
       VALUES ($1,$2)
       ON CONFLICT (user_a_id, user_b_id) DO UPDATE SET user_a_id=EXCLUDED.user_a_id
       RETURNING *`,
      [a, b]
    );

    await db.query(
      `UPDATE connect_requests SET status='accepted', conversation_id=$1 WHERE id=$2`,
      [conv.id, cr.id]
    );

    const invName = await senderName(req.user.id);
    await createNotification(
      cr.sender_id,
      'connect_accepted',
      `${invName} accepted your request!`,
      `You can now chat and call. Tap to open the conversation.`,
      { conversation_id: conv.id, connect_request_id: cr.id }
    );

    res.json({ ok: true, conversation_id: conv.id });
  } catch (err) {
    console.error('[CONNECT ACCEPT]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/connect-requests/:id/decline — investor declines
router.post('/:id/decline', auth, async (req, res) => {
  if (req.user.role !== 'investor') return res.status(403).json({ error: 'Investors only' });

  try {
    const { rows: [cr] } = await db.query(
      `SELECT * FROM connect_requests WHERE id=$1 AND investor_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!cr) return res.status(404).json({ error: 'Request not found' });
    if (cr.status !== 'pending') return res.status(400).json({ error: 'Request already handled' });

    await db.query(`UPDATE connect_requests SET status='declined' WHERE id=$1`, [cr.id]);

    const invName = await senderName(req.user.id);
    await createNotification(
      cr.sender_id,
      'connect_declined',
      `${invName} declined your request`,
      `Your investor connect request was not accepted.`,
      { connect_request_id: cr.id }
    );

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
