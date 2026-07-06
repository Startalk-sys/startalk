/**
 * StarTalk Match Algorithm
 *
 * Scores a founder against an investor + active session.
 * Returns an integer 0–100.
 *
 * Component breakdown:
 *   25 pts  Niche alignment
 *   20 pts  Phase match
 *   20 pts  Budget compatibility
 *   35 pts  Profile quality
 *     └ 14 pts  Profile completeness  (40% of 35)
 *     └ 10.5 pts Pitch preview         (30% of 35)
 *     └ 10.5 pts Reputation score      (30% of 35)
 */

/**
 * @param {object} founder        — row from startup_profiles JOIN users
 * @param {object} investorProfile — row from investor_profiles
 * @param {object} session        — row from sessions
 * @returns {{ total: number, breakdown: object }}
 */
function scoreFounder(founder, investorProfile, session) {
  const breakdown = {
    niche: 0,
    phase: 0,
    budget: 0,
    completeness: 0,
    pitchPreview: 0,
    reputation: 0,
  };

  // ── 1. Niche alignment (25 pts) ──────────────────────────────
  const founderIndustry = (founder.industry || '').toLowerCase().trim();

  // Build list of investor niche keywords: session filter + investor focus_industries
  const investorNiches = [
    ...(Array.isArray(investorProfile.focus_industries) ? investorProfile.focus_industries : []),
    session.filter_niche || '',
  ]
    .map((n) => n.toLowerCase().trim())
    .filter(Boolean);

  if (founderIndustry && investorNiches.length) {
    const exactMatch = investorNiches.some((n) => n === founderIndustry);
    const partialMatch = investorNiches.some(
      (n) => founderIndustry.includes(n) || n.includes(founderIndustry)
    );
    if (exactMatch) breakdown.niche = 25;
    else if (partialMatch) breakdown.niche = 15;
  }

  // ── 2. Phase match (20 pts) ───────────────────────────────────
  // Use session filter_stages if set, otherwise investor's preferred_stages
  const stagesToMatch =
    session.filter_stages?.length
      ? session.filter_stages
      : investorProfile.preferred_stages || [];

  if (founder.current_phase && stagesToMatch.includes(founder.current_phase)) {
    breakdown.phase = 20;
  }

  // ── 3. Budget compatibility (20 pts) ─────────────────────────
  const goal = parseFloat(founder.funding_goal) || 0;

  // Session filters take priority; fall back to investor's investment range
  const rangeMin = parseFloat(session.filter_min_budget || investorProfile.min_investment || 0);
  const rangeMax = parseFloat(session.filter_max_budget || investorProfile.max_investment || 0);

  if (goal > 0 && (rangeMin > 0 || rangeMax > 0)) {
    const effectiveMax = rangeMax || Infinity;
    if (goal >= rangeMin && goal <= effectiveMax) {
      breakdown.budget = 20; // within range
    } else {
      // Within 2× of range boundaries → partial credit
      const looseMin = rangeMin * 0.5;
      const looseMax = effectiveMax === Infinity ? Infinity : effectiveMax * 2;
      if (goal >= looseMin && goal <= looseMax) breakdown.budget = 10;
    }
  } else {
    // No budget constraint set — give neutral partial credit
    breakdown.budget = 10;
  }

  // ── 4. Profile quality (35 pts) ──────────────────────────────

  // 4a. Profile completeness → 0–14 pts
  const completeness = Math.min(100, Math.max(0, founder.completeness_score || 0));
  breakdown.completeness = Math.round((completeness / 100) * 14);

  // 4b. Pitch preview → 0–10.5 pts
  if (founder.pitch_video_url && founder.pitch_video_url.trim()) {
    breakdown.pitchPreview = 10.5;
  } else if (founder.pitch_summary && founder.pitch_summary.trim().length >= 50) {
    breakdown.pitchPreview = 5;
  }

  // 4c. Reputation → 0–10.5 pts
  // Founders below 30 reputation are excluded before scoring (suspended),
  // but we score normally here to keep the function pure.
  const reputation = Math.min(100, Math.max(0, founder.reputation_points ?? 100));
  breakdown.reputation = Math.round((reputation / 100) * 10.5 * 10) / 10;

  const total = Math.round(
    breakdown.niche +
    breakdown.phase +
    breakdown.budget +
    breakdown.completeness +
    breakdown.pitchPreview +
    breakdown.reputation
  );

  return { total: Math.min(100, total), breakdown };
}

module.exports = { scoreFounder };
