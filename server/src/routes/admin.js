const router = require('express').Router();
const db = require('../db');
const adminAuth = require('../middleware/adminAuth');

const VERIFICATION_HOLD_HOURS = 24;

// GET /api/admin/verification-queue
// Returns all investors grouped by status, with user email and hours since submission
router.get('/verification-queue', adminAuth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        ip.*,
        u.email,
        EXTRACT(EPOCH FROM (NOW() - ip.submitted_at)) / 3600 AS hours_since_submission,
        CASE
          WHEN ip.submitted_at IS NULL THEN false
          WHEN EXTRACT(EPOCH FROM (NOW() - ip.submitted_at)) / 3600 >= $1 THEN true
          ELSE false
        END AS eligible_for_approval
      FROM investor_profiles ip
      JOIN users u ON ip.user_id = u.id
      WHERE ip.submitted_at IS NOT NULL
      ORDER BY
        CASE ip.verification_status
          WHEN 'pending_verification' THEN 1
          WHEN 'verified'             THEN 2
          WHEN 'rejected'             THEN 3
        END,
        ip.submitted_at ASC
    `, [VERIFICATION_HOLD_HOURS]);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/admin/investors/:id/approve
// Marks investor as verified — enforces 24h minimum server-side
router.patch('/investors/:id/approve', adminAuth, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT submitted_at, verification_status FROM investor_profiles WHERE id = $1',
      [req.params.id]
    );

    if (!rows.length)
      return res.status(404).json({ error: 'Investor profile not found' });

    const { submitted_at, verification_status } = rows[0];

    if (!submitted_at)
      return res.status(400).json({ error: 'Investor has not submitted their profile yet' });

    if (verification_status === 'verified')
      return res.status(400).json({ error: 'Investor is already verified' });

    const hoursElapsed = (Date.now() - new Date(submitted_at).getTime()) / 3_600_000;
    if (hoursElapsed < VERIFICATION_HOLD_HOURS) {
      const remaining = (VERIFICATION_HOLD_HOURS - hoursElapsed).toFixed(1);
      return res.status(400).json({
        error: `Verification hold period not met. ${remaining} hours remaining.`,
      });
    }

    const { rows: updated } = await db.query(
      `UPDATE investor_profiles
       SET verification_status = 'verified', verified_at = NOW(), admin_notes = $1
       WHERE id = $2
       RETURNING *`,
      [req.body.notes || null, req.params.id]
    );

    res.json(updated[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/admin/investors/:id/reject
router.patch('/investors/:id/reject', adminAuth, async (req, res) => {
  const { notes } = req.body;

  try {
    const { rows } = await db.query(
      `UPDATE investor_profiles
       SET verification_status = 'rejected', admin_notes = $1
       WHERE id = $2
       RETURNING *`,
      [notes || null, req.params.id]
    );

    if (!rows.length)
      return res.status(404).json({ error: 'Investor profile not found' });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/flagged-founders
router.get('/flagged-founders', adminAuth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT
         sp.id, sp.name, sp.industry, sp.current_phase,
         sp.flagged_at, sp.flag_reason, sp.flagged_for_review,
         u.email,
         COALESCE(
           json_agg(
             json_build_object(
               'category',   fr.category,
               'note',       fr.note,
               'reported_at',fr.created_at,
               'reporter_email', ru.email
             ) ORDER BY fr.created_at DESC
           ) FILTER (WHERE fr.id IS NOT NULL),
           '[]'
         ) AS reports
       FROM startup_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN founder_reports fr ON fr.startup_user_id = sp.user_id
       LEFT JOIN users ru ON ru.id = fr.reporter_id
       WHERE sp.flagged_for_review = TRUE
       GROUP BY sp.id, u.email
       ORDER BY sp.flagged_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('[ADMIN FLAGGED ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/admin/founders/:id/clear-flag
router.patch('/founders/:id/clear-flag', adminAuth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `UPDATE startup_profiles
       SET flagged_for_review=FALSE, flagged_at=NULL, flag_reason=NULL
       WHERE user_id=$1 RETURNING id, name`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Founder not found' });
    res.json({ ok: true, founder: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/stats — quick dashboard numbers
router.get('/stats', adminAuth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        COUNT(*) FILTER (WHERE verification_status = 'pending_verification' AND submitted_at IS NOT NULL) AS pending,
        COUNT(*) FILTER (WHERE verification_status = 'verified')  AS verified,
        COUNT(*) FILTER (WHERE verification_status = 'rejected')  AS rejected,
        COUNT(*) AS total
      FROM investor_profiles
    `);
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
