/**
 * Completeness score formula for startup profiles.
 *
 * Each field carries a weight. Score = sum of weights for filled fields,
 * expressed as a percentage (0–100), rounded to nearest integer.
 *
 * Weights are intentionally unequal — pitch content matters more than URLs.
 */

const FIELDS = [
  { key: 'name',                weight: 15 },
  { key: 'one_line_description', weight: 15 },
  { key: 'industry',            weight: 10 },
  { key: 'current_phase',       weight: 10 },
  { key: 'funding_goal',        weight: 10 },
  { key: 'pitch_summary',       weight: 25 }, // written pitch — high weight
  { key: 'pitch_video_url',     weight: 10 }, // optional video URL
  { key: 'website',             weight: 5  },
];

const TOTAL_WEIGHT = FIELDS.reduce((sum, f) => sum + f.weight, 0); // 100

/**
 * @param {object} profile - startup_profiles row (or partial form body)
 * @returns {number} integer 0–100
 */
function calcCompletenessScore(profile) {
  const earned = FIELDS.reduce((sum, { key, weight }) => {
    const val = profile[key];
    const filled = val !== null && val !== undefined && String(val).trim() !== '';
    return sum + (filled ? weight : 0);
  }, 0);

  return Math.round((earned / TOTAL_WEIGHT) * 100);
}

module.exports = { calcCompletenessScore, FIELDS };
