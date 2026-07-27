const router = require('express').Router();
const webpush = require('web-push');
const db = require('../db');
const auth = require('../middleware/auth');

webpush.setVapidDetails(
  'mailto:noreply@startalk.app',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

// POST /api/push/subscribe — save or update push subscription
router.post('/subscribe', auth, async (req, res) => {
  const { subscription } = req.body;
  if (!subscription?.endpoint) return res.status(400).json({ error: 'subscription required' });
  try {
    await db.query(
      `INSERT INTO push_subscriptions (user_id, endpoint, keys)
       VALUES ($1,$2,$3)
       ON CONFLICT (user_id, endpoint) DO UPDATE SET keys=$3, updated_at=NOW()`,
      [req.user.id, subscription.endpoint, JSON.stringify(subscription.keys)]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('[PUSH SUBSCRIBE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/push/unsubscribe
router.post('/unsubscribe', auth, async (req, res) => {
  const { endpoint } = req.body;
  try {
    await db.query(
      `DELETE FROM push_subscriptions WHERE user_id=$1 AND endpoint=$2`,
      [req.user.id, endpoint]
    );
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/push/vapid-public-key
router.get('/vapid-public-key', (_req, res) => {
  res.json({ key: process.env.VAPID_PUBLIC_KEY });
});

module.exports = router;
