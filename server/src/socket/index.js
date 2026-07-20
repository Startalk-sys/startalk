const jwt = require('jsonwebtoken');
const db  = require('../db');

let _io = null;
function getIO() {
  if (!_io) throw new Error('Socket.io not initialised yet');
  return _io;
}

module.exports = function initSocket(io) {
  _io = io;

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`[SOCKET] connected: ${socket.user.id} (${socket.user.role})`);

    // ── Per-user room ──────────────────────────────────────────
    socket.join(`user:${socket.user.id}`);

    // ── Auto-join community rooms based on memberships ─────────
    try {
      const { rows } = await db.query(
        `SELECT community FROM community_memberships WHERE user_id=$1`,
        [socket.user.id]
      );
      for (const { community } of rows) socket.join(`community:${community}`);

      // Also join private group rooms
      const { rows: groups } = await db.query(
        `SELECT group_id FROM group_members WHERE user_id=$1`, [socket.user.id]
      );
      for (const { group_id } of groups) socket.join(`group:${group_id}`);
    } catch { /* non-fatal */ }

    // ── Community room join/leave (called when entering the page) ──
    socket.on('community:join_room', async ({ community }) => {
      const { rows } = await db.query(
        `SELECT 1 FROM community_memberships WHERE user_id=$1 AND community=$2`,
        [socket.user.id, community]
      );
      if (rows.length) socket.join(`community:${community}`);
    });

    socket.on('community:leave_room', ({ community }) => {
      socket.leave(`community:${community}`);
    });

    socket.on('group:join_room', async ({ group_id }) => {
      const { rows } = await db.query(
        `SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2`,
        [group_id, socket.user.id]
      );
      if (rows.length) socket.join(`group:${group_id}`);
    });

    // ── Match messaging ────────────────────────────────────────
    socket.on('join_match', async (matchId) => {
      const { rows } = await db.query(
        `SELECT m.id FROM matches m
         LEFT JOIN startup_profiles  sp ON m.startup_id  = sp.id
         LEFT JOIN investor_profiles ip ON m.investor_id = ip.id
         WHERE m.id = $1 AND (sp.user_id = $2 OR ip.user_id = $2)`,
        [matchId, socket.user.id]
      );
      if (rows.length) socket.join(`match:${matchId}`);
    });
    socket.on('leave_match', (matchId) => socket.leave(`match:${matchId}`));

    socket.on('send_message', async ({ matchId, content, media_url, reply_to_id }) => {
      if (!content?.trim() && !media_url) return;
      try {
        const { rows: access } = await db.query(
          `SELECT m.id FROM matches m
           LEFT JOIN startup_profiles sp ON m.startup_id = sp.id
           LEFT JOIN investor_profiles ip ON m.investor_id = ip.id
           WHERE m.id = $1 AND m.status = 'accepted'
             AND (sp.user_id = $2 OR ip.user_id = $2)`,
          [matchId, socket.user.id]
        );
        if (!access.length) return;

        let replyContent = null, replySenderName = null;
        if (reply_to_id) {
          const { rows: [replied] } = await db.query(
            `SELECT m.content, u.name FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = $1`,
            [reply_to_id]
          );
          if (replied) { replyContent = replied.content; replySenderName = replied.name; }
        }

        const { rows } = await db.query(
          `INSERT INTO messages (match_id, sender_id, content, media_url, reply_to_id, reply_to_content, reply_to_sender_name)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [matchId, socket.user.id, content?.trim() || null, media_url || null, reply_to_id || null, replyContent, replySenderName]
        );
        io.to(`match:${matchId}`).emit('new_message', rows[0]);
      } catch {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[SOCKET] disconnected: ${socket.user.id}`);
    });
  });
};

module.exports.getIO = getIO;
