/**
 * Reputation utilities
 *
 * Called by the reviews system (Phase 5) to deduct points.
 * Automatically applies a 48-hour suspension when points drop below 30.
 */
const db = require('../db');

const SUSPENSION_THRESHOLD = 30;
const SUSPENSION_HOURS = 48;

/**
 * Deduct points from a user's reputation.
 * @param {string} userId   — UUID from users table
 * @param {string} role     — 'startup' | 'investor'
 * @param {number} points   — positive number to deduct
 * @param {string} reason   — logged reason (for audit trail)
 * @returns {object}        — updated profile row
 */
async function deductReputation(userId, role, points, reason = '') {
  const table = role === 'investor' ? 'investor_profiles' : 'startup_profiles';

  const { rows } = await db.query(
    `UPDATE ${table}
     SET
       reputation_points = GREATEST(0, reputation_points - $2),
       suspended_until = CASE
         WHEN (reputation_points - $2) < ${SUSPENSION_THRESHOLD}
              AND (suspended_until IS NULL OR suspended_until <= NOW())
         THEN NOW() + INTERVAL '${SUSPENSION_HOURS} hours'
         ELSE suspended_until
       END,
       updated_at = NOW()
     WHERE user_id = $1
     RETURNING reputation_points, suspended_until`,
    [userId, points]
  );

  if (!rows.length) throw new Error('Profile not found');

  console.log(
    `[REPUTATION] user=${userId} role=${role} deducted=${points} ` +
    `new_score=${rows[0].reputation_points} suspended_until=${rows[0].suspended_until || 'none'} ` +
    `reason="${reason}"`
  );

  return rows[0];
}

/**
 * Restore points (e.g. positive review or admin override).
 */
async function addReputation(userId, role, points, reason = '') {
  const table = role === 'investor' ? 'investor_profiles' : 'startup_profiles';

  const { rows } = await db.query(
    `UPDATE ${table}
     SET
       reputation_points = LEAST(100, reputation_points + $2),
       updated_at = NOW()
     WHERE user_id = $1
     RETURNING reputation_points, suspended_until`,
    [userId, points]
  );

  if (!rows.length) throw new Error('Profile not found');

  console.log(
    `[REPUTATION] user=${userId} role=${role} added=${points} ` +
    `new_score=${rows[0].reputation_points} reason="${reason}"`
  );

  return rows[0];
}

/**
 * Lift a suspension early (admin action).
 */
async function liftSuspension(userId, role) {
  const table = role === 'investor' ? 'investor_profiles' : 'startup_profiles';
  const { rows } = await db.query(
    `UPDATE ${table} SET suspended_until = NULL, updated_at = NOW()
     WHERE user_id = $1 RETURNING reputation_points`,
    [userId]
  );
  return rows[0];
}

module.exports = { deductReputation, addReputation, liftSuspension };
