const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/search?q=&type=all|users|posts
router.get('/', auth, async (req, res) => {
  const q = (req.query.q || '').trim();
  const type = req.query.type || 'all';
  if (!q) return res.json({ users: [], posts: [] });

  try {
    let users = [], posts = [];

    if (type === 'all' || type === 'users') {
      const { rows } = await db.query(
        `SELECT u.id, u.role,
           COALESCE(ip.name, sp.name, np.name, u.email) AS name,
           COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS photo_url,
           COALESCE(ip.firm, sp.industry, np.skills) AS detail,
           hm.community AS home_community
         FROM users u
         LEFT JOIN investor_profiles ip ON ip.user_id=u.id
         LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
         LEFT JOIN newbie_profiles   np ON np.user_id=u.id
         LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
         WHERE u.id != $1
           AND LOWER(COALESCE(ip.name, sp.name, np.name, u.email)) LIKE LOWER($2)
         LIMIT 20`,
        [req.user.id, `%${q}%`]
      );
      users = rows;
    }

    if (type === 'all' || type === 'posts') {
      const { rows } = await db.query(
        `SELECT cp.id, cp.title, cp.body, cp.tag, cp.community, cp.created_at,
           COALESCE(ip.name,sp.name,np.name) AS author_name,
           COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS author_photo,
           (SELECT COUNT(*)::int FROM community_likes cl WHERE cl.post_id=cp.id) AS likes
         FROM community_posts cp
         JOIN users u ON u.id=cp.author_id
         LEFT JOIN investor_profiles ip ON ip.user_id=u.id
         LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
         LEFT JOIN newbie_profiles   np ON np.user_id=u.id
         WHERE cp.flagged=FALSE
           AND (LOWER(cp.title) LIKE LOWER($1) OR LOWER(cp.body) LIKE LOWER($1))
         ORDER BY cp.created_at DESC
         LIMIT 20`,
        [`%${q}%`]
      );
      posts = rows;
    }

    res.json({ users, posts });
  } catch (err) {
    console.error('[SEARCH]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
