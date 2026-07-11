const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

const VALID_PHASES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

// GET /api/investors — verified only
router.get('/', auth, async (_req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM investor_profiles
       WHERE verification_status = 'verified'
       ORDER BY verified_at DESC`
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/investors/profile/me — must come BEFORE /:id
router.get('/profile/me', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM investor_profiles WHERE user_id = $1', [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Profile not found' });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/investors/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM investor_profiles WHERE id = $1', [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/investors/profile — create or update
router.put('/profile', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Only investor accounts can update an investor profile' });

  const {
    name,
    bio,
    firm,
    focus_industries,
    investment_stages,    // legacy field kept for compat
    preferred_stages,     // spec field: which founder phases they prefer
    min_investment,
    max_investment,
    meetings_per_day,
    avatar_url,
    investment_background,
    linkedin_url,
  } = req.body;

  // Validate preferred_stages values
  if (preferred_stages && Array.isArray(preferred_stages)) {
    const invalid = preferred_stages.filter((s) => !VALID_PHASES.includes(s));
    if (invalid.length)
      return res.status(400).json({ error: `Invalid preferred_stages: ${invalid.join(', ')}` });
  }

  // Validate meetings_per_day range
  const meetingsCap = parseInt(meetings_per_day, 10);
  if (meetings_per_day !== undefined && (isNaN(meetingsCap) || meetingsCap < 1 || meetingsCap > 50))
    return res.status(400).json({ error: 'meetings_per_day must be between 1 and 50' });

  try {
    const { rows } = await db.query(
      `INSERT INTO investor_profiles
         (user_id, name, bio, firm, focus_industries, investment_stages,
          preferred_stages, min_investment, max_investment,
          meetings_per_day, avatar_url, investment_background, linkedin_url,
          submitted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         name                  = $2,
         bio                   = $3,
         firm                  = $4,
         focus_industries      = $5,
         investment_stages     = $6,
         preferred_stages      = $7,
         min_investment        = $8,
         max_investment        = $9,
         meetings_per_day      = $10,
         avatar_url            = $11,
         investment_background = $12,
         linkedin_url          = $13,
         submitted_at          = COALESCE(investor_profiles.submitted_at, NOW()),
         updated_at            = NOW()
       RETURNING *`,
      [
        req.user.id, name, bio, firm,
        focus_industries, investment_stages, preferred_stages,
        min_investment, max_investment,
        meetingsCap || 3,
        avatar_url, investment_background, linkedin_url,
      ]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error('[INVESTOR PROFILE ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

// GET /api/investors/stats/me
router.get('/stats/me', auth, async (req, res) => {
  if (req.user.role !== 'investor') return res.status(403).json({ error: 'Forbidden' });
  try {
    const [sessions, reviews, matches] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total,
                  SUM(CASE WHEN si.status='completed' THEN 1 ELSE 0 END) AS completed
                FROM pitch_sessions ps
                JOIN session_invites si ON si.session_id = ps.id
                WHERE ps.investor_id = $1`, [req.user.id]),
      db.query(`SELECT COUNT(*) AS total,
                  ROUND(AVG(overall_investor),1) AS avg_overall,
                  ROUND(AVG(punctuality),1) AS avg_punctuality,
                  ROUND(AVG(respectfulness),1) AS avg_respect,
                  ROUND(AVG(clarity_decision),1) AS avg_clarity
                FROM session_reviews WHERE reviewee_id = $1`, [req.user.id]),
      db.query(`SELECT COUNT(*) AS total FROM matches
                WHERE investor_id=(SELECT id FROM investor_profiles WHERE user_id=$1)`, [req.user.id]),
    ]);
    res.json({
      sessions: sessions.rows[0],
      reviews:  reviews.rows[0],
      matches:  matches.rows[0],
    });
  } catch (err) {
    console.error('[INVESTOR STATS]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});
