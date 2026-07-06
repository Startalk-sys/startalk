/**
 * suspensionCheck middleware
 *
 * Blocks any request from a user whose profile reputation has dropped below 30.
 * Attach AFTER the `auth` middleware so req.user is populated.
 *
 * Suspension is stored as `suspended_until TIMESTAMPTZ` on the profile table.
 * When the timestamp is in the past the suspension has expired automatically.
 */
const db = require('../db');

module.exports = async function suspensionCheck(req, res, next) {
  try {
    const table =
      req.user.role === 'investor' ? 'investor_profiles' : 'startup_profiles';

    const { rows } = await db.query(
      `SELECT suspended_until, reputation_points FROM ${table} WHERE user_id = $1`,
      [req.user.id]
    );

    if (!rows.length) return next(); // no profile yet — let route handle it

    const { suspended_until, reputation_points } = rows[0];

    if (suspended_until && new Date(suspended_until) > new Date()) {
      const resumesAt = new Date(suspended_until).toISOString();
      return res.status(403).json({
        error: 'Account suspended',
        reason: `Your reputation score dropped below 30. Access resumes at ${resumesAt}.`,
        suspended_until: resumesAt,
        reputation_points,
      });
    }

    next();
  } catch (err) {
    console.error('[SUSPENSION CHECK ERROR]', err.message);
    next(); // fail open — don't block legitimate users on DB errors
  }
};
