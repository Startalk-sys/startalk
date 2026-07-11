const router     = require('express').Router();
const db         = require('../db');
const auth       = require('../middleware/auth');
const { getIO }  = require('../socket');
const { calcCompletenessScore } = require('../lib/completeness');

const REPORT_CATEGORIES = ['phase_mismatch','funding_ask_mismatch','misleading_description','other'];
const FLAG_THRESHOLD    = 3;   // distinct investor reports within 30 days

const VALID_PHASES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

// GET /api/startups — startup profiles (investor + startup roles only; newbies use /newbies/discover/founders)
router.get('/', auth, async (req, res) => {
  if (req.user.role === 'newbie')
    return res.status(403).json({ error: 'Use /api/newbies/discover/founders to browse startups' });
  try {
    const { rows } = await db.query(
      'SELECT * FROM startup_profiles ORDER BY completeness_score DESC, created_at DESC'
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/startups/profile/me — must come BEFORE /:id
router.get('/profile/me', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM startup_profiles WHERE user_id = $1', [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Profile not found' });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/startups/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM startup_profiles WHERE id = $1', [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/startups/profile — create or update
router.put('/profile', auth, async (req, res) => {
  if (req.user.role !== 'startup')
    return res.status(403).json({ error: 'Only startup accounts can update a startup profile' });

  const {
    name,
    one_line_description,
    industry,
    current_phase,
    funding_goal,
    pitch_summary,
    pitch_video_url,
    website,
    logo_url,
  } = req.body;

  // Server-side phase validation
  if (current_phase && !VALID_PHASES.includes(current_phase))
    return res.status(400).json({ error: `current_phase must be one of: ${VALID_PHASES.join(', ')}` });

  // Calculate completeness score from submitted data
  const score = calcCompletenessScore({
    name, one_line_description, industry, current_phase,
    funding_goal, pitch_summary, pitch_video_url, website,
  });

  try {
    const { rows } = await db.query(
      `INSERT INTO startup_profiles
         (user_id, name, one_line_description, industry, current_phase,
          funding_goal, pitch_summary, pitch_video_url, website, logo_url,
          completeness_score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (user_id) DO UPDATE SET
         name                 = $2,
         one_line_description = $3,
         industry             = $4,
         current_phase        = $5,
         funding_goal         = $6,
         pitch_summary        = $7,
         pitch_video_url      = $8,
         website              = $9,
         logo_url             = $10,
         completeness_score   = $11,
         updated_at           = NOW()
       RETURNING *`,
      [
        req.user.id, name, one_line_description, industry, current_phase,
        funding_goal, pitch_summary, pitch_video_url, website, logo_url,
        score,
      ]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error('[STARTUP PROFILE ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/startups/:id/report — investor reports a founder post-session
router.post('/:id/report', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Only investors can report founders' });

  const { category, note, session_id } = req.body;
  if (!REPORT_CATEGORIES.includes(category))
    return res.status(400).json({ error: `category must be one of: ${REPORT_CATEGORIES.join(', ')}` });

  const startupUserId = req.params.id;

  try {
    // Verify the investor actually had a completed session with this founder
    const { rows: [proof] } = await db.query(
      `SELECT si.id FROM session_invites si
       JOIN sessions s ON s.id = si.session_id
       JOIN investor_profiles ip ON ip.id = s.investor_id
       WHERE ip.user_id = $1
         AND si.founder_user_id = $2
         AND si.status = 'completed'
       LIMIT 1`,
      [req.user.id, startupUserId]
    );
    if (!proof)
      return res.status(403).json({ error: 'You can only report founders you have had a completed session with' });

    // Insert report (one per investor per founder — ON CONFLICT updates category/note)
    await db.query(
      `INSERT INTO founder_reports (reporter_id, startup_user_id, session_id, category, note)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (reporter_id, startup_user_id) DO UPDATE
         SET category=$4, note=$5, created_at=NOW()`,
      [req.user.id, startupUserId, session_id || null, category, note?.trim() || null]
    );

    // Check if threshold reached: 3 distinct investors in last 30 days
    const { rows: [{ report_count }] } = await db.query(
      `SELECT COUNT(DISTINCT reporter_id)::int AS report_count
       FROM founder_reports
       WHERE startup_user_id=$1 AND created_at > NOW() - INTERVAL '30 days'`,
      [startupUserId]
    );

    if (report_count >= FLAG_THRESHOLD) {
      // Flag the founder — only if not already flagged
      const { rows: [updated] } = await db.query(
        `UPDATE startup_profiles
         SET flagged_for_review=TRUE,
             flagged_at=COALESCE(flagged_at, NOW()),
             flag_reason='Reported by ' || $2 || ' investor(s) in the last 30 days'
         WHERE user_id=$1 AND flagged_for_review=FALSE
         RETURNING user_id`,
        [startupUserId, report_count]
      );

      // Notify the founder (only once, when freshly flagged)
      if (updated) {
        const { rows: [notif] } = await db.query(
          `INSERT INTO notifications (user_id, type, title, body, data)
           VALUES ($1, 'account_flagged',
             'Your account has been flagged for review',
             'Multiple investors have reported a concern about your profile accuracy. Our team will review this and may reach out. No action is required from you yet.',
             '{}'::jsonb)
           RETURNING *`,
          [startupUserId]
        );
        getIO().to(`user:${startupUserId}`).emit('notification', notif);
      }
    }

    res.json({ ok: true, report_count });
  } catch (err) {
    console.error('[FOUNDER REPORT ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

// GET /api/startups/stats/me
router.get('/stats/me', auth, async (req, res) => {
  if (req.user.role !== 'startup') return res.status(403).json({ error: 'Forbidden' });
  try {
    const [sessions, reviews, matches] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total,
                  SUM(CASE WHEN si.status='completed' THEN 1 ELSE 0 END) AS completed
                FROM session_invites si WHERE si.founder_user_id=$1`, [req.user.id]),
      db.query(`SELECT COUNT(*) AS total,
                  ROUND(AVG(pitch_clarity),1) AS avg_clarity,
                  ROUND(AVG(honesty),1) AS avg_honesty,
                  ROUND(AVG(preparation),1) AS avg_preparation,
                  ROUND(AVG(overall_founder),1) AS avg_overall
                FROM session_reviews WHERE reviewee_id=$1`, [req.user.id]),
      db.query(`SELECT COUNT(*) AS total FROM matches
                WHERE startup_id=(SELECT id FROM startup_profiles WHERE user_id=$1)`, [req.user.id]),
    ]);
    res.json({
      sessions: sessions.rows[0],
      reviews:  reviews.rows[0],
      matches:  matches.rows[0],
    });
  } catch (err) {
    console.error('[STARTUP STATS]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});
