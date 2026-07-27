const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');
const { getIO } = require('../socket');

// Get messages for a match (only participants)
router.get('/:matchId', auth, async (req, res) => {
  try {
    const { rows: access } = await db.query(
      `SELECT m.id FROM matches m
       LEFT JOIN startup_profiles sp ON m.startup_id = sp.id
       LEFT JOIN investor_profiles ip ON m.investor_id = ip.id
       WHERE m.id = $1 AND (sp.user_id = $2 OR ip.user_id = $2)`,
      [req.params.matchId, req.user.id]
    );
    if (!access.length) return res.status(403).json({ error: 'Access denied' });

    const { rows } = await db.query(
      'SELECT * FROM messages WHERE match_id = $1 ORDER BY created_at ASC',
      [req.params.matchId]
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send a message (REST fallback; real-time via Socket.io)
router.post('/:matchId', auth, async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'content is required' });

  try {
    const { rows: access } = await db.query(
      `SELECT m.id FROM matches m
       LEFT JOIN startup_profiles sp ON m.startup_id = sp.id
       LEFT JOIN investor_profiles ip ON m.investor_id = ip.id
       WHERE m.id = $1 AND m.status = 'accepted' AND (sp.user_id = $2 OR ip.user_id = $2)`,
      [req.params.matchId, req.user.id]
    );
    if (!access.length) return res.status(403).json({ error: 'Match not accepted or access denied' });

    const { rows } = await db.query(
      'INSERT INTO messages (match_id, sender_id, content) VALUES ($1,$2,$3) RETURNING *',
      [req.params.matchId, req.user.id, content]
    );
    res.status(201).json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/messages/:matchId/:msgId
router.delete('/:matchId/:msgId', auth, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM messages WHERE id=$1 AND sender_id=$2 AND match_id=$3`,
      [req.params.msgId, req.user.id, req.params.matchId]
    );
    if (!rowCount) return res.status(403).json({ error: 'Not found or not yours' });
    getIO().to(`match:${req.params.matchId}`).emit('message_deleted', { message_id: parseInt(req.params.msgId) });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
