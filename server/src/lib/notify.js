const db = require('../db');
const sendPush = require('./sendPush');
const { getIO } = require('../socket');

async function notify(userId, type, title, body, data = {}) {
  try {
    const { rows: [n] } = await db.query(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [userId, type, title, body, data]
    );
    getIO().to(`user:${userId}`).emit('notification', n);
    sendPush(userId, { title, body: body || title, data, tag: type });
  } catch (err) {
    console.error('[NOTIFY]', err.message);
  }
}

module.exports = notify;
