const router = require('express').Router();
const db     = require('../db');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/waitlist
router.post('/', async (req, res) => {
  const { email, source } = req.body;
  if (!email || !EMAIL_RE.test(email.trim()))
    return res.status(400).json({ error: 'A valid email address is required' });

  try {
    await db.query(
      `INSERT INTO waitlist (email, source) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING`,
      [email.trim().toLowerCase(), source || 'landing']
    );
    const { rows: [{ count }] } = await db.query(
      `SELECT COUNT(*)::int AS count FROM waitlist`
    );
    res.json({ ok: true, total: count });
  } catch (err) {
    console.error('[WAITLIST ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/waitlist/count — public count for social proof
router.get('/count', async (_req, res) => {
  try {
    const { rows: [{ count }] } = await db.query(
      `SELECT COUNT(*)::int AS count FROM waitlist`
    );
    res.json({ count });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
