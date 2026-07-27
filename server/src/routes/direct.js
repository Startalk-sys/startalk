const router   = require('express').Router();
const auth     = require('../middleware/auth');
const db       = require('../db');
const { getIO } = require('../socket');
const { encrypt, decrypt } = require('../lib/crypto');
const notify = require('../lib/notify');

// POST /api/direct/start — get-or-create a direct conversation with another user
router.post('/start', auth, async (req, res) => {
  const { user_id } = req.body;
  if (!user_id) return res.status(400).json({ error: 'user_id required' });
  if (user_id === req.user.id) return res.status(400).json({ error: 'Cannot chat with yourself' });

  try {
    // Check if conversation already exists
    const { rows: [existing] } = await db.query(
      `SELECT id FROM direct_conversations
       WHERE (user_a_id=$1 AND user_b_id=$2) OR (user_a_id=$2 AND user_b_id=$1)`,
      [req.user.id, user_id]
    );
    if (existing) return res.json({ conversation_id: existing.id });

    // Create new conversation
    const { rows: [created] } = await db.query(
      `INSERT INTO direct_conversations (user_a_id, user_b_id) VALUES ($1,$2) RETURNING id`,
      [req.user.id, user_id]
    );
    res.status(201).json({ conversation_id: created.id });
  } catch (err) {
    console.error('[DIRECT START ERROR]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/direct — list my direct conversations with partner info
router.get('/', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT
         dc.id,
         dc.created_at,
         other.id         AS partner_id,
         other.role       AS partner_role,
         COALESCE(ip.name, sp.name, np.name, other.email) AS partner_name,
         COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS partner_photo,
         (SELECT content FROM direct_messages dm
          WHERE dm.conversation_id = dc.id
          ORDER BY dm.created_at DESC LIMIT 1) AS last_message_raw,
         (SELECT created_at FROM direct_messages dm
          WHERE dm.conversation_id = dc.id
          ORDER BY dm.created_at DESC LIMIT 1) AS last_message_at,
         (SELECT COUNT(*) FROM direct_messages dm
          WHERE dm.conversation_id = dc.id AND dm.sender_id != $1 AND dm.read = FALSE)::int AS unread_count
       FROM direct_conversations dc
       JOIN users other ON other.id = CASE
         WHEN dc.user_a_id = $1 THEN dc.user_b_id
         ELSE dc.user_a_id
       END
       LEFT JOIN investor_profiles ip ON ip.user_id = other.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = other.id
       LEFT JOIN newbie_profiles   np ON np.user_id = other.id
       WHERE dc.user_a_id = $1 OR dc.user_b_id = $1
       ORDER BY last_message_at DESC NULLS LAST, dc.created_at DESC`,
      [req.user.id]
    );

    const processed = rows.map(row => ({
      ...row,
      last_message: row.last_message_raw ? decrypt(row.last_message_raw) : null,
      last_message_raw: undefined,
    }));

    res.json(processed);
  } catch (err) {
    console.error('[DIRECT LIST ERROR]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/direct/:id/messages
router.get('/:id/messages', auth, async (req, res) => {
  try {
    const { rows: [conv] } = await db.query(
      `SELECT * FROM direct_conversations WHERE id=$1 AND (user_a_id=$2 OR user_b_id=$2)`,
      [req.params.id, req.user.id]
    );
    if (!conv) return res.status(403).json({ error: 'Access denied' });

    const { rows } = await db.query(
      `SELECT dm.id, dm.conversation_id, dm.sender_id, dm.content, dm.media_url,
              dm.read, dm.created_at, dm.reply_to_id,
              COALESCE(ip.name, sp.name, np.name, u.email) AS sender_name,
              COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS sender_photo,
              rdm.content AS reply_to_content,
              COALESCE(rip.name, rsp.name, rnp.name, ru.email) AS reply_to_sender_name
       FROM direct_messages dm
       JOIN users u ON u.id = dm.sender_id
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
       LEFT JOIN newbie_profiles   np ON np.user_id = u.id
       LEFT JOIN direct_messages rdm ON rdm.id = dm.reply_to_id
       LEFT JOIN users ru ON ru.id = rdm.sender_id
       LEFT JOIN investor_profiles rip ON rip.user_id = ru.id
       LEFT JOIN startup_profiles  rsp ON rsp.user_id = ru.id
       LEFT JOIN newbie_profiles   rnp ON rnp.user_id = ru.id
       WHERE dm.conversation_id = $1
       ORDER BY dm.created_at ASC`,
      [req.params.id]
    );

    // Mark messages from the other person as read
    await db.query(
      `UPDATE direct_messages SET read=TRUE
       WHERE conversation_id=$1 AND sender_id != $2 AND read=FALSE`,
      [req.params.id, req.user.id]
    );

    const decrypted = rows.map(row => ({
      ...row,
      content: row.content ? decrypt(row.content) : '',
      reply_to_content: row.reply_to_content ? decrypt(row.reply_to_content) : null,
    }));
    res.json(decrypted);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/direct/:id/messages
router.post('/:id/messages', auth, async (req, res) => {
  const { content, media_url, reply_to_id } = req.body;
  if (!content?.trim() && !media_url) return res.status(400).json({ error: 'content or media required' });

  try {
    const { rows: [conv] } = await db.query(
      `SELECT * FROM direct_conversations WHERE id=$1 AND (user_a_id=$2 OR user_b_id=$2)`,
      [req.params.id, req.user.id]
    );
    if (!conv) return res.status(403).json({ error: 'Access denied' });

    const { rows: [msg] } = await db.query(
      `INSERT INTO direct_messages (conversation_id, sender_id, content, media_url, reply_to_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.params.id, req.user.id, encrypt(content?.trim() || ''), media_url || null, reply_to_id || null]
    );

    // Get sender display name + photo
    const { rows: [sender] } = await db.query(
      `SELECT COALESCE(ip.name, sp.name, np.name, u.email) AS name,
              COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS photo_url
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
       LEFT JOIN newbie_profiles   np ON np.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    let reply_to_content = null;
    let reply_to_sender_name = null;
    if (reply_to_id) {
      const { rows: [rMsg] } = await db.query(
        `SELECT dm.content,
                COALESCE(ip.name, sp.name, np.name, u.email) AS sender_name
         FROM direct_messages dm
         JOIN users u ON u.id = dm.sender_id
         LEFT JOIN investor_profiles ip ON ip.user_id = u.id
         LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
         LEFT JOIN newbie_profiles   np ON np.user_id = u.id
         WHERE dm.id = $1`, [reply_to_id]
      );
      if (rMsg) {
        reply_to_content = rMsg.content ? decrypt(rMsg.content) : '';
        reply_to_sender_name = rMsg.sender_name;
      }
    }

    const msgWithName = { ...msg, content: content?.trim() || '', media_url: media_url || null, reply_to_id: reply_to_id || null, reply_to_content, reply_to_sender_name, sender_name: sender?.name || '', sender_photo: sender?.photo_url || null };

    // Emit to both participants
    const partnerId = conv.user_a_id === req.user.id ? conv.user_b_id : conv.user_a_id;
    getIO().to(`user:${partnerId}`).emit('direct:message', { conversation_id: req.params.id, message: msgWithName });
    getIO().to(`user:${req.user.id}`).emit('direct:message', { conversation_id: req.params.id, message: msgWithName });

    res.status(201).json(msgWithName);

    // Notify recipient (non-blocking)
    setImmediate(async () => {
      const notifTitle = `${sender?.name || 'Someone'} sent you a message`;
      const notifBody = (media_url && !content?.trim()) ? 'Sent a photo' : (content?.trim() || '').slice(0, 100);
      await notify(partnerId, 'direct_message', notifTitle, notifBody, { conversation_id: req.params.id });
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/direct/:id/messages/:msgId
router.delete('/:id/messages/:msgId', auth, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM direct_messages WHERE id=$1 AND sender_id=$2 AND conversation_id=$3`,
      [req.params.msgId, req.user.id, req.params.id]
    );
    if (!rowCount) return res.status(403).json({ error: 'Not found or not yours' });
    getIO().to(`direct:${req.params.id}`).emit('direct:message_deleted', { message_id: parseInt(req.params.msgId) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
