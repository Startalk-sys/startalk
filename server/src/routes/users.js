const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/users/:userId/profile — public profile
router.get('/:userId/profile', auth, async (req, res) => {
  try {
    const { rows: [user] } = await db.query(
      `SELECT u.id, u.role, u.created_at,
         COALESCE(ip.name, sp.name, np.name, u.email) AS name,
         COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS photo_url,
         ip.firm, ip.bio AS investor_bio, ip.focus_areas, ip.min_investment, ip.max_investment,
         ip.verification_status,
         sp.startup_name, sp.tagline, sp.industry, sp.phase, sp.bio AS startup_bio,
         sp.website, sp.linkedin,
         np.bio AS newbie_bio, np.skills, np.looking_for,
         hm.community AS home_community
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       WHERE u.id=$1`,
      [req.params.userId]
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Reviews received
    const { rows: reviews } = await db.query(
      `SELECT r.rating, r.comment, r.created_at,
         COALESCE(ip.name,sp.name,np.name,u.email) AS reviewer_name,
         COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS reviewer_photo
       FROM reviews r
       JOIN users u ON u.id=r.reviewer_id
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       WHERE r.reviewee_id=$1
       ORDER BY r.created_at DESC LIMIT 10`,
      [req.params.userId]
    );
    const avgRating = reviews.length
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

    res.json({ ...user, reviews, avg_rating: avgRating });
  } catch (err) {
    console.error('[USER PROFILE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
