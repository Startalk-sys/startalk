const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// POST /api/matches — investor expresses interest in a startup
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Only investors can initiate matches' });

  const { startup_id } = req.body;

  try {
    // Enforce: investor must be verified before initiating any match
    const investorRes = await db.query(
      'SELECT id, verification_status FROM investor_profiles WHERE user_id = $1',
      [req.user.id]
    );

    if (!investorRes.rows.length)
      return res.status(400).json({ error: 'Complete your investor profile first' });

    const { id: investorId, verification_status } = investorRes.rows[0];

    if (verification_status !== 'verified')
      return res.status(403).json({
        error: 'Your account must be verified before you can match with startups. Verification takes up to 24 hours.',
      });

    const { rows } = await db.query(
      `INSERT INTO matches (startup_id, investor_id)
       VALUES ($1, $2)
       ON CONFLICT (startup_id, investor_id) DO NOTHING
       RETURNING *`,
      [startup_id, investorId]
    );

    res.status(201).json(rows[0] || { message: 'Match already exists' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/matches — all matches for current user
router.get('/', auth, async (req, res) => {
  try {
    let query;
    if (req.user.role === 'startup') {
      query = `
        SELECT m.*,
               ip.name        AS investor_name,
               ip.firm,
               ip.avatar_url,
               ip.verification_status
        FROM matches m
        JOIN startup_profiles  sp ON m.startup_id  = sp.id
        JOIN investor_profiles ip ON m.investor_id = ip.id
        WHERE sp.user_id = $1
        ORDER BY m.created_at DESC`;
    } else {
      query = `
        SELECT m.*,
               sp.name        AS startup_name,
               sp.industry,
               sp.stage,
               sp.logo_url
        FROM matches m
        JOIN investor_profiles ip ON m.investor_id = ip.id
        JOIN startup_profiles  sp ON m.startup_id  = sp.id
        WHERE ip.user_id = $1
        ORDER BY m.created_at DESC`;
    }
    const { rows } = await db.query(query, [req.user.id]);
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/matches/:id — startup accepts or rejects
router.patch('/:id', auth, async (req, res) => {
  if (req.user.role !== 'startup')
    return res.status(403).json({ error: 'Only startups can respond to matches' });

  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status))
    return res.status(400).json({ error: 'status must be accepted or rejected' });

  try {
    const { rows } = await db.query(
      `UPDATE matches SET status = $1, updated_at = NOW()
       WHERE id = $2
         AND startup_id = (SELECT id FROM startup_profiles WHERE user_id = $3)
       RETURNING *`,
      [status, req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Match not found' });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
