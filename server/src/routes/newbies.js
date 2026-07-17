const router     = require('express').Router();
const auth       = require('../middleware/auth');
const db         = require('../db');
const { getIO }  = require('../socket');

// GET /api/newbies/profile/me
router.get('/profile/me', auth, async (req, res) => {
  if (req.user.role !== 'newbie') return res.status(403).json({ error: 'Newbies only' });
  try {
    const { rows: [profile] } = await db.query(
      `SELECT * FROM newbie_profiles WHERE user_id=$1`, [req.user.id]
    );
    res.json(profile || null);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/newbies/profile/me
router.put('/profile/me', auth, async (req, res) => {
  if (req.user.role !== 'newbie') return res.status(403).json({ error: 'Newbies only' });
  const { name, bio, skills, interests, interested_fields, aspiration, education, past_experience, previous_projects } = req.body;
  try {
    const { rows: [profile] } = await db.query(
      `INSERT INTO newbie_profiles
         (user_id, name, bio, skills, interests, interested_fields, aspiration, education, past_experience, previous_projects)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (user_id) DO UPDATE SET
         name=$2, bio=$3, skills=$4, interests=$5,
         interested_fields=$6, aspiration=$7, education=$8,
         past_experience=$9, previous_projects=$10,
         updated_at=NOW()
       RETURNING *`,
      [req.user.id, name||null, bio||null, skills||null, interests||null,
       interested_fields||null, aspiration||null, education||null,
       past_experience||null, previous_projects||null]
    );
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/newbies/discover/investors
router.get('/discover/investors', auth, async (req, res) => {
  if (req.user.role !== 'newbie') return res.status(403).json({ error: 'Newbies only' });
  try {
    const { rows } = await db.query(
      `SELECT u.id, ip.name, ip.bio, ip.firm, ip.focus_industries, ip.investment_background,
              ip.verification_status, ip.photo_url
       FROM users u
       JOIN investor_profiles ip ON ip.user_id = u.id
       WHERE u.role = 'investor' AND ip.verification_status = 'verified'
       ORDER BY ip.name`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/newbies/discover/founders
router.get('/discover/founders', auth, async (req, res) => {
  if (req.user.role !== 'newbie') return res.status(403).json({ error: 'Newbies only' });
  try {
    const { rows } = await db.query(
      `SELECT u.id, sp.name, sp.one_line_description, sp.industry, sp.current_phase,
              sp.pitch_summary, sp.website, sp.photo_url
       FROM users u
       JOIN startup_profiles sp ON sp.user_id = u.id
       WHERE u.role = 'startup'
       ORDER BY sp.name`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/newbies/connect — send a connection request
router.post('/connect', auth, async (req, res) => {
  if (req.user.role !== 'newbie') return res.status(403).json({ error: 'Newbies only' });
  const { target_id, message } = req.body;
  if (!target_id || !message?.trim()) {
    return res.status(400).json({ error: 'target_id and message are required' });
  }
  try {
    // Verify target exists and is investor or startup
    const { rows: [target] } = await db.query(
      `SELECT id, role FROM users WHERE id=$1 AND role IN ('investor','startup')`, [target_id]
    );
    if (!target) return res.status(404).json({ error: 'Target user not found' });

    const { rows: [request] } = await db.query(
      `INSERT INTO newbie_connection_requests (newbie_id, target_id, message)
       VALUES ($1,$2,$3)
       ON CONFLICT (newbie_id, target_id) DO UPDATE SET message=$3, status='pending', created_at=NOW()
       RETURNING *`,
      [req.user.id, target_id, message.trim()]
    );

    // Get newbie's name for the notification
    const { rows: [newbieProfile] } = await db.query(
      `SELECT np.name, u.email FROM users u
       LEFT JOIN newbie_profiles np ON np.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    const senderName = newbieProfile?.name || newbieProfile?.email || 'A newbie';
    const targetRole = target.role === 'investor' ? 'investor' : 'founder';

    // Insert DB notification for target
    const { rows: [notif] } = await db.query(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1, 'connection_request', $2, $3, $4)
       RETURNING *`,
      [
        target_id,
        `${senderName} wants to connect`,
        request.message.length > 120
          ? request.message.slice(0, 117) + '…'
          : request.message,
        JSON.stringify({ request_id: request.id, newbie_id: req.user.id, sender_name: senderName }),
      ]
    );

    // Push to target's socket room
    getIO().to(`user:${target_id}`).emit('notification', notif);

    res.json(request);
  } catch (err) {
    console.error('[NEWBIE CONNECT ERROR]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/newbies/connect/:requestId/accept — investor/founder accepts a newbie's request
router.post('/connect/:requestId/accept', auth, async (req, res) => {
  const { requestId } = req.params;
  try {
    const { rows: [request] } = await db.query(
      `SELECT * FROM newbie_connection_requests WHERE id=$1 AND target_id=$2`,
      [requestId, req.user.id]
    );
    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (request.status !== 'pending') return res.status(409).json({ error: `Request already ${request.status}` });

    await db.query(
      `UPDATE newbie_connection_requests SET status='accepted' WHERE id=$1`,
      [requestId]
    );

    // Create direct conversation (idempotent — order user ids so UNIQUE holds regardless of caller)
    const [a, b] = [request.newbie_id, req.user.id].sort();
    const { rows: [conv] } = await db.query(
      `INSERT INTO direct_conversations (user_a_id, user_b_id)
       VALUES ($1,$2)
       ON CONFLICT (user_a_id, user_b_id) DO UPDATE SET user_a_id=EXCLUDED.user_a_id
       RETURNING *`,
      [a, b]
    );

    // Notify newbie that request was accepted
    const { rows: [acceptorProfile] } = await db.query(
      `SELECT COALESCE(ip.name, sp.name, u.email) AS name
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles sp ON sp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    const acceptorName = acceptorProfile?.name || 'Someone';

    const { rows: [notif] } = await db.query(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1, 'connection_accepted', $2, $3, $4)
       RETURNING *`,
      [
        request.newbie_id,
        `${acceptorName} accepted your connection request`,
        'You can now chat with them in your messages.',
        JSON.stringify({ conversation_id: conv.id }),
      ]
    );
    getIO().to(`user:${request.newbie_id}`).emit('notification', notif);

    res.json({ ok: true, conversation_id: conv.id });
  } catch (err) {
    console.error('[ACCEPT CONNECTION ERROR]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/newbies/connect/:requestId/decline
router.post('/connect/:requestId/decline', auth, async (req, res) => {
  const { requestId } = req.params;
  try {
    const { rows: [request] } = await db.query(
      `SELECT * FROM newbie_connection_requests WHERE id=$1 AND target_id=$2`,
      [requestId, req.user.id]
    );
    if (!request) return res.status(404).json({ error: 'Request not found' });
    await db.query(
      `UPDATE newbie_connection_requests SET status='declined' WHERE id=$1`,
      [requestId]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/newbies/connections — my sent connection requests
router.get('/connections', auth, async (req, res) => {
  if (req.user.role !== 'newbie') return res.status(403).json({ error: 'Newbies only' });
  try {
    const { rows } = await db.query(
      `SELECT ncr.*, u.email as target_email,
              COALESCE(ip.name, sp.name) as target_name,
              u.role as target_role
       FROM newbie_connection_requests ncr
       JOIN users u ON u.id = ncr.target_id
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles sp ON sp.user_id = u.id
       WHERE ncr.newbie_id = $1
       ORDER BY ncr.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
