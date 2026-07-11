const router = require('express').Router();
const auth   = require('../middleware/auth');
const db     = require('../db');

// POST /api/contact
router.post('/', auth, async (req, res) => {
  const { gmail, complaint, username } = req.body;
  if (!gmail?.trim())     return res.status(400).json({ error: 'Gmail address is required' });
  if (!complaint?.trim()) return res.status(400).json({ error: 'Complaint is required' });
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(gmail.trim())) return res.status(400).json({ error: 'Invalid email address' });

  try {
    await db.query(
      `INSERT INTO contact_submissions (user_id, username, gmail, complaint)
       VALUES ($1, $2, $3, $4)`,
      [req.user.id, username?.trim() || null, gmail.trim(), complaint.trim()]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('[CONTACT]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
