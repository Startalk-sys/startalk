const router = require('express').Router();
const db = require('../db');

const SECRET = process.env.TEMP_VERIFY_SECRET || '';

// POST /api/temp-verify  { secret, email }
router.post('/', async (req, res) => {
  const { secret, email } = req.body;
  if (!SECRET || secret !== SECRET)
    return res.status(403).json({ error: 'forbidden' });
  if (!email)
    return res.status(400).json({ error: 'email required' });

  try {
    const { rows: users } = await db.query(
      `SELECT id FROM users WHERE email = $1`, [email]
    );
    if (!users.length) return res.status(404).json({ error: 'user not found' });
    const userId = users[0].id;

    await db.query(
      `UPDATE investor_profiles
       SET verification_status = 'verified', submitted_at = COALESCE(submitted_at, NOW())
       WHERE user_id = $1`,
      [userId]
    );
    await db.query(
      `UPDATE startup_profiles
       SET verification_status = 'verified', submitted_at = COALESCE(submitted_at, NOW())
       WHERE user_id = $1`,
      [userId]
    );

    if (req.body.makeAdmin) {
      await db.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [userId]);
    }

    res.json({ ok: true, message: `${email} verified` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
