const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Resend } = require('resend');
const db = require('../db');
const { getIO } = require('../socket');

const resend = new Resend(process.env.RESEND_API_KEY);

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

// POST /api/auth/change-password
router.post('/change-password', require('../middleware/auth'), async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ error: 'Both fields required' });
  if (new_password.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
  try {
    const { rows: [user] } = await db.query('SELECT password FROM users WHERE id=$1', [req.user.id]);
    const valid = await bcrypt.compare(current_password, user.password);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });
    const hash = await bcrypt.hash(new_password, 12);
    await db.query('UPDATE users SET password=$1 WHERE id=$2', [hash, req.user.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });
  try {
    const { rows: [user] } = await db.query('SELECT id FROM users WHERE email=$1', [email]);
    // Always respond OK so we don't leak whether email exists
    if (!user) return res.json({ ok: true });

    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await db.query(
      `INSERT INTO password_reset_tokens (user_id, token, expires_at)
       VALUES ($1,$2,$3)
       ON CONFLICT (user_id) DO UPDATE SET token=$2, expires_at=$3, used=FALSE`,
      [user.id, token, expires]
    );

    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
    await resend.emails.send({
      from: 'StarTalk <noreply@startalk.app>',
      to: email,
      subject: 'Reset your StarTalk password',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px">
          <img src="${process.env.CLIENT_URL}/logo.svg" height="32" style="margin-bottom:24px"/>
          <h2 style="font-size:20px;font-weight:700;margin:0 0 8px">Reset your password</h2>
          <p style="color:#666;margin:0 0 24px">Click the button below to choose a new password. This link expires in 1 hour.</p>
          <a href="${resetUrl}" style="display:inline-block;background:#3B6FF5;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">
            Reset Password
          </a>
          <p style="color:#999;font-size:12px;margin-top:32px">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('[FORGOT PASSWORD]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ error: 'token and password required' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  try {
    const { rows: [row] } = await db.query(
      `SELECT * FROM password_reset_tokens WHERE token=$1 AND used=FALSE AND expires_at > NOW()`,
      [token]
    );
    if (!row) return res.status(400).json({ error: 'Invalid or expired reset link' });

    const hash = await bcrypt.hash(password, 12);
    await db.query('UPDATE users SET password=$1 WHERE id=$2', [hash, row.user_id]);
    await db.query('UPDATE password_reset_tokens SET used=TRUE WHERE token=$1', [token]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/change-password
router.post('/change-password', require('../middleware/auth'), async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ error: 'current_password and new_password required' });
  if (new_password.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
  try {
    const { rows: [user] } = await db.query('SELECT password FROM users WHERE id=$1', [req.user.id]);
    const valid = await bcrypt.compare(current_password, user.password);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });
    const hash = await bcrypt.hash(new_password, 12);
    await db.query('UPDATE users SET password=$1 WHERE id=$2', [hash, req.user.id]);
    res.json({ ok: true });
  } catch (err) {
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
