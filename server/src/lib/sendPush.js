const webpush = require('web-push');
const db = require('../db');

webpush.setVapidDetails(
  'mailto:noreply@startalk.app',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

async function sendPush(userId, payload) {
  try {
    const { rows } = await db.query(
      `SELECT endpoint, keys FROM push_subscriptions WHERE user_id=$1`,
      [userId]
    );
    for (const row of rows) {
      const sub = { endpoint: row.endpoint, keys: row.keys };
      webpush.sendNotification(sub, JSON.stringify(payload)).catch(async (err) => {
        // 410 Gone = subscription expired, clean it up
        if (err.statusCode === 410) {
          await db.query(
            `DELETE FROM push_subscriptions WHERE user_id=$1 AND endpoint=$2`,
            [userId, row.endpoint]
          ).catch(() => {});
        }
      });
    }
  } catch (err) {
    console.error('[SEND PUSH]', err.message);
  }
}

module.exports = sendPush;
