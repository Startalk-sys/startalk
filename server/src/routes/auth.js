const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { getIO } = require('../socket');

const VALID_ROLES = ['investor', 'startup', 'newbie'];
const HOME_COMMUNITY = { investor: 'investor', startup: 'startup', newbie: 'newbie' };

router.post('/register', async (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password || !role)
    return res.status(400).json({ error: 'email, password, and role are required' });
  if (!VALID_ROLES.includes(role))
    return res.status(400).json({ error: 'role must be investor, startup, or newbie' });

  try {
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await db.query(
      'INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING id, email, role',
      [email, hash, role]
    );
    const user = rows[0];

    // auto-join home community
    const homeCommunity = HOME_COMMUNITY[role];
    if (homeCommunity) {
      await db.query(
        `INSERT INTO community_memberships (user_id, community, is_home)
         VALUES ($1,$2,TRUE) ON CONFLICT DO NOTHING`,
        [user.id, homeCommunity]
      ).catch(() => {}); // non-fatal if communities table not yet ready
    }

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });
    res.status(201).json({ user, token });
  } catch (err) {
    console.error('[REGISTER ERROR]', err.message, err.code);
    if (err.code === '23505') return res.status(409).json({ error: 'Email already in use' });
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'email and password are required' });

  try {
    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, rows[0].password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const { password: _pw, ...user } = rows[0];
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });
    res.json({ user, token });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/me', require('../middleware/auth'), async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, email, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/auth/photo — upload/update profile photo (base64)
router.put('/photo', require('../middleware/auth'), async (req, res) => {
  const { photo_url } = req.body;
  if (!photo_url) return res.status(400).json({ error: 'photo_url required' });
  // Limit: ~5MB base64 ≈ ~3.75MB image
  if (photo_url.length > 7 * 1024 * 1024) return res.status(400).json({ error: 'Photo too large (max ~5MB)' });

  const table = req.user.role === 'startup'  ? 'startup_profiles'
              : req.user.role === 'investor' ? 'investor_profiles'
              : 'newbie_profiles';
  try {
    const { rowCount } = await db.query(
      `UPDATE ${table} SET photo_url = $2 WHERE user_id = $1`,
      [req.user.id, photo_url]
    );
    if (rowCount === 0) {
      return res.status(400).json({ error: 'Please complete your profile before uploading a photo.' });
    }
    res.json({ ok: true, photo_url });
    // Let any open page know this user's photo changed
    getIO().to(`user:${req.user.id}`).emit('profile:photo_updated', { user_id: req.user.id, photo_url });
  } catch (err) {
    console.error('[PHOTO UPLOAD]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/photo — get my current photo_url
router.get('/photo', require('../middleware/auth'), async (req, res) => {
  const table = req.user.role === 'startup'  ? 'startup_profiles'
              : req.user.role === 'investor' ? 'investor_profiles'
              : 'newbie_profiles';
  try {
    const { rows: [row] } = await db.query(
      `SELECT photo_url FROM ${table} WHERE user_id = $1`, [req.user.id]
    );
    res.json({ photo_url: row?.photo_url || null });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
