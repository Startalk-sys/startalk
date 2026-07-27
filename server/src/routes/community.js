/**
 * community.js — routes for all three communities
 * investor | startup | newbie
 */
const router = require('express').Router();
const auth   = require('../middleware/auth');
const db     = require('../db');
const { createMeetingRoom, createMeetingToken } = require('../lib/daily');
const { getIO } = require('../socket');

// ── helpers ───────────────────────────────────────────────────────
const HOME = { investor: 'investor', startup: 'startup', newbie: 'newbie' };
const VALID = ['investor','startup','newbie'];

const createNotification = require('../lib/notify');

function homeCommunity(role) { return HOME[role] || null; }

// Find all post IDs that are versions of the same content (original + copies).
// Uses source_community + author_id + body matching — no new column needed.
async function findAllVersionIds(postId) {
  const { rows: [p] } = await db.query(
    `SELECT id, author_id, body, community, source_community
     FROM community_posts WHERE id=$1`,
    [postId]
  );
  if (!p) return [postId];
  // The source community is the community of the original post
  const srcComm = (p.source_community && p.source_community !== p.community)
    ? p.source_community   // this is a copy
    : p.community;         // this is the original
  const { rows } = await db.query(
    `SELECT id FROM community_posts
     WHERE author_id=$1 AND body=$2 AND source_community=$3`,
    [p.author_id, p.body, srcComm]
  );
  const ids = rows.map(r => r.id);
  return ids.length > 0 ? ids : [postId];
}

// Resolve to the original post ID for storing new comments.
async function resolveCanonicalId(postId) {
  const { rows: [p] } = await db.query(
    `SELECT id, author_id, body, community, source_community
     FROM community_posts WHERE id=$1`,
    [postId]
  );
  if (!p) return postId;
  if (!p.source_community || p.source_community === p.community) return p.id;
  // It's a copy — find the original
  const { rows: [orig] } = await db.query(
    `SELECT id FROM community_posts
     WHERE author_id=$1 AND community=$2 AND source_community=$2 AND body=$3
     ORDER BY created_at ASC LIMIT 1`,
    [p.author_id, p.source_community, p.body]
  );
  return orig?.id || p.id;
}
function communityLabel(c) {
  return c === 'investor' ? 'Investor Community'
       : c === 'startup'  ? 'Startup Community'
       : 'Newbie Community';
}

async function senderName(userId) {
  const { rows: [ip] } = await db.query(
    `SELECT name FROM investor_profiles WHERE user_id=$1`, [userId]
  );
  if (ip?.name) return ip.name;
  const { rows: [sp] } = await db.query(
    `SELECT name FROM startup_profiles WHERE user_id=$1`, [userId]
  );
  if (sp?.name) return sp.name;
  const { rows: [np] } = await db.query(
    `SELECT name FROM newbie_profiles WHERE user_id=$1`, [userId]
  );
  return np?.name || 'Unknown';
}

async function requireMember(req, res, next) {
  const { slug } = req.params;
  if (!VALID.includes(slug)) return res.status(404).json({ error: 'Community not found' });
  const { rows } = await db.query(
    `SELECT 1 FROM community_memberships WHERE user_id=$1 AND community=$2`,
    [req.user.id, slug]
  );
  if (!rows.length) return res.status(403).json({ error: 'Join this community first' });
  next();
}

// ── Membership ────────────────────────────────────────────────────

// GET /api/community/my-communities
router.get('/my-communities', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT community, is_home, joined_at FROM community_memberships WHERE user_id=$1`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/join  { community }
router.post('/join', auth, async (req, res) => {
  const { community } = req.body;
  if (!VALID.includes(community)) return res.status(400).json({ error: 'Invalid community' });
  const isHome = homeCommunity(req.user.role) === community;
  try {
    await db.query(
      `INSERT INTO community_memberships (user_id, community, is_home)
       VALUES ($1,$2,$3) ON CONFLICT (user_id, community) DO NOTHING`,
      [req.user.id, community, isHome]
    );
    // join socket room
    const io = getIO();
    io.to(`user:${req.user.id}`).emit('community:joined', { community });
    res.json({ ok: true, community });
  } catch (err) {
    console.error('[COMMUNITY JOIN]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/:slug/leave
router.delete('/:slug/leave', auth, async (req, res) => {
  const { slug } = req.params;
  // cannot leave home community
  const { rows: [m] } = await db.query(
    `SELECT is_home FROM community_memberships WHERE user_id=$1 AND community=$2`,
    [req.user.id, slug]
  );
  if (!m) return res.status(404).json({ error: 'Not a member' });
  if (m.is_home) return res.status(403).json({ error: 'Cannot leave your home community' });
  await db.query(
    `DELETE FROM community_memberships WHERE user_id=$1 AND community=$2`,
    [req.user.id, slug]
  );
  res.json({ ok: true });
});

// GET /api/community/user/:userId/posts — must be before /:slug to avoid route conflict
router.get('/user/:userId/posts', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT
         cp.id, cp.title, cp.body, cp.tag, cp.post_type, cp.media_url,
         cp.community, cp.source_community, cp.created_at,
         (SELECT COUNT(*)::int FROM community_likes cl WHERE cl.post_id=cp.id) AS likes,
         (SELECT COUNT(*)::int FROM community_comments cc WHERE cc.post_id=cp.id AND cc.flagged=FALSE) AS comment_count
       FROM community_posts cp
       WHERE cp.author_id=$1 AND cp.flagged=FALSE
         AND cp.community IN (
           SELECT community FROM community_memberships WHERE user_id=$2
         )
       ORDER BY cp.created_at DESC
       LIMIT 20`,
      [req.params.userId, req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('[USER POSTS]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/community/search-users?q= — search users by name (for adding to groups)
router.get('/search-users', auth, async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json([]);
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.role,
         COALESCE(ip.name, sp.name, np.name, u.email) AS name,
         COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS photo_url
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
       LEFT JOIN newbie_profiles   np ON np.user_id = u.id
       WHERE u.id != $1
         AND LOWER(COALESCE(ip.name, sp.name, np.name, u.email)) LIKE LOWER($2)
       LIMIT 20`,
      [req.user.id, `%${q}%`]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/community/:slug  — info + my membership
router.get('/:slug', auth, async (req, res) => {
  const { slug } = req.params;
  if (!VALID.includes(slug)) return res.status(404).json({ error: 'Not found' });
  try {
    const { rows: [membership] } = await db.query(
      `SELECT community, is_home, joined_at FROM community_memberships
       WHERE user_id=$1 AND community=$2`,
      [req.user.id, slug]
    );
    const { rows: [{ count }] } = await db.query(
      `SELECT COUNT(*)::int AS count FROM community_memberships WHERE community=$1`,
      [slug]
    );
    res.json({ slug, label: communityLabel(slug), member_count: count, membership: membership || null });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Members ───────────────────────────────────────────────────────

// GET /api/community/:slug/members
router.get('/:slug/members', auth, requireMember, async (req, res) => {
  const { slug } = req.params;
  try {
    const { rows } = await db.query(
      `SELECT
         u.id AS user_id, u.role,
         COALESCE(ip.name, sp.name, np.name) AS name,
         COALESCE(ip.firm, sp.industry, np.skills) AS detail,
         COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS photo_url,
         cm.is_home, cm.joined_at,
         hm.community AS home_community
       FROM community_memberships cm
       JOIN users u ON u.id = cm.user_id
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
       LEFT JOIN newbie_profiles   np ON np.user_id = u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       WHERE cm.community=$1
       ORDER BY cm.joined_at`,
      [slug]
    );
    res.json(rows);
  } catch (err) {
    console.error('[MEMBERS]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Chat ──────────────────────────────────────────────────────────

// GET /api/community/:slug/chat?before=<timestamp>
router.get('/:slug/chat', auth, requireMember, async (req, res) => {
  const { slug } = req.params;
  const before = req.query.before || new Date().toISOString();
  try {
    const { rows } = await db.query(
      `SELECT
         m.id, m.content, m.media_url, m.created_at, m.reply_to_id,
         u.id AS sender_id, u.role,
         COALESCE(ip.name, sp.name, np.name) AS sender_name,
         COALESCE(ip.firm, sp.industry, np.skills) AS sender_detail,
         COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS sender_photo,
         hm.community AS home_community,
         rm.content AS reply_to_content,
         COALESCE(rip.name, rsp.name, rnp.name) AS reply_to_sender_name
       FROM community_chat_messages m
       JOIN users u ON u.id = m.sender_id
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
       LEFT JOIN newbie_profiles   np ON np.user_id = u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       LEFT JOIN community_chat_messages rm ON rm.id = m.reply_to_id
       LEFT JOIN users ru ON ru.id = rm.sender_id
       LEFT JOIN investor_profiles rip ON rip.user_id = ru.id
       LEFT JOIN startup_profiles  rsp ON rsp.user_id = ru.id
       LEFT JOIN newbie_profiles   rnp ON rnp.user_id = ru.id
       WHERE m.community=$1 AND m.created_at < $2
       ORDER BY m.created_at DESC
       LIMIT 50`,
      [slug, before]
    );
    res.json(rows.reverse()); // oldest first
  } catch (err) {
    console.error('[CHAT GET]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/:slug/chat
router.post('/:slug/chat', auth, requireMember, async (req, res) => {
  const { slug } = req.params;
  const { content, media_url, reply_to_id } = req.body;
  if (!content?.trim() && !media_url) return res.status(400).json({ error: 'content or media required' });
  if (content && content.length > 1000) return res.status(400).json({ error: 'Message too long' });
  try {
    const { rows: [msg] } = await db.query(
      `INSERT INTO community_chat_messages (community, sender_id, content, media_url, reply_to_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, content, media_url, created_at, reply_to_id`,
      [slug, req.user.id, content?.trim() || '', media_url || null, reply_to_id || null]
    );
    // get sender meta for broadcast
    const { rows: [u] } = await db.query(
      `SELECT u.role,
         COALESCE(ip.name,sp.name,np.name) AS sender_name,
         COALESCE(ip.firm,sp.industry,np.skills) AS sender_detail,
         hm.community AS home_community
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       WHERE u.id=$1`, [req.user.id]
    );
    const { rows: [photo] } = await db.query(
      `SELECT COALESCE(ip.photo_url, sp.photo_url, np.photo_url) AS sender_photo
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       WHERE u.id=$1`, [req.user.id]
    );
    let reply_to_content = null;
    let reply_to_sender_name = null;
    if (reply_to_id) {
      const { rows: [rMsg] } = await db.query(
        `SELECT m.content, COALESCE(ip.name,sp.name,np.name) AS sender_name
         FROM community_chat_messages m
         JOIN users ru ON ru.id = m.sender_id
         LEFT JOIN investor_profiles ip ON ip.user_id=ru.id
         LEFT JOIN startup_profiles  sp ON sp.user_id=ru.id
         LEFT JOIN newbie_profiles   np ON np.user_id=ru.id
         WHERE m.id=$1`, [reply_to_id]
      );
      if (rMsg) { reply_to_content = rMsg.content; reply_to_sender_name = rMsg.sender_name; }
    }
    const full = { ...msg, sender_id: req.user.id, media_url: msg.media_url, sender_photo: photo?.sender_photo || null, reply_to_content, reply_to_sender_name, ...u };
    getIO().to(`community:${slug}`).emit('community:message', { community: slug, message: full });
    res.status(201).json(full);
  } catch (err) {
    console.error('[CHAT POST]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/:slug/chat/:msgId
router.delete('/:slug/chat/:msgId', auth, requireMember, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM community_chat_messages WHERE id=$1 AND sender_id=$2 AND community=$3`,
      [req.params.msgId, req.user.id, req.params.slug]
    );
    if (!rowCount) return res.status(403).json({ error: 'Not found or not yours' });
    getIO().to(`community:${req.params.slug}`).emit('community:message_deleted', { message_id: parseInt(req.params.msgId) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Posts ─────────────────────────────────────────────────────────

// GET /api/community/:slug/posts
router.get('/:slug/posts', auth, requireMember, async (req, res) => {
  const { slug } = req.params;
  const limit  = Math.min(parseInt(req.query.limit) || 20, 50);
  const offset = parseInt(req.query.offset) || 0;
  try {
    const { rows } = await db.query(
      `SELECT
         cp.id, cp.title, cp.body, cp.tag, cp.post_type, cp.media_url,
         cp.source_community, cp.looking_for_role, cp.looking_for_desc,
         cp.created_at, cp.updated_at,
         u.role AS author_role,
         COALESCE(ip.name,sp.name,np.name) AS author_name,
         COALESCE(ip.firm,sp.industry,np.skills) AS author_detail,
         COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS author_photo,
         hm.community AS author_home_community,
         (SELECT COUNT(*)::int FROM community_likes cl WHERE cl.post_id=cp.id) AS likes,
         EXISTS(SELECT 1 FROM community_likes cl WHERE cl.post_id=cp.id AND cl.user_id=$3) AS liked,
         (SELECT COUNT(*)::int FROM community_comments cc WHERE cc.post_id=cp.id AND cc.flagged=FALSE) AS comment_count,
         cp.author_id,
         cp.author_id=$3 AS is_mine
       FROM community_posts cp
       JOIN users u ON u.id=cp.author_id
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       WHERE cp.community=$1 AND cp.flagged=FALSE
       ORDER BY cp.created_at DESC
       LIMIT $2 OFFSET $4`,
      [slug, limit, req.user.id, offset]
    );
    res.json(rows);
  } catch (err) {
    console.error('[POSTS GET]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/:slug/posts
router.post('/:slug/posts', auth, requireMember, async (req, res) => {
  const { slug } = req.params;
  const { title, body, tag, post_type, looking_for_role, looking_for_desc, cross_post_to, media_url } = req.body;

  if (!body?.trim() && !media_url) return res.status(400).json({ error: 'body or media required' });
  if (post_type === 'looking_for' && !looking_for_desc?.trim())
    return res.status(400).json({ error: 'looking_for_desc required for looking_for posts' });

  try {
    const type = post_type === 'looking_for' ? 'looking_for' : 'post';
    const { rows: [post] } = await db.query(
      `INSERT INTO community_posts
         (author_id, community, title, body, tag, post_type, source_community, looking_for_role, looking_for_desc, media_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id, title, body, tag, post_type, source_community, media_url, created_at`,
      [req.user.id, slug, title?.trim()||null, body?.trim()||'', tag||null,
       type, slug, looking_for_role||null, looking_for_desc?.trim()||null, media_url||null]
    );

    // cross-post to other communities
    const extraCommunities = (cross_post_to || []).filter(c => VALID.includes(c) && c !== slug);
    for (const dest of extraCommunities) {
      await db.query(
        `INSERT INTO community_posts
           (author_id, community, title, body, tag, post_type, source_community, looking_for_role, looking_for_desc, media_url, canonical_post_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [req.user.id, dest, title?.trim()||null, body?.trim()||'', tag||null,
         type, slug, looking_for_role||null, looking_for_desc?.trim()||null, media_url||null, post.id]
      );
    }

    res.status(201).json(post);
  } catch (err) {
    console.error('[POST CREATE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/community/:slug/posts/:id
router.patch('/:slug/posts/:id', auth, requireMember, async (req, res) => {
  const { title, body, tag } = req.body;
  try {
    const { rows: [post] } = await db.query(
      `UPDATE community_posts SET
         title=COALESCE($1,title), body=COALESCE($2,body),
         tag=COALESCE($3,tag), updated_at=NOW()
       WHERE id=$4 AND author_id=$5 AND community=$6
       RETURNING id, title, body, tag, updated_at`,
      [title?.trim()||null, body?.trim()||null, tag||null,
       req.params.id, req.user.id, req.params.slug]
    );
    if (!post) return res.status(404).json({ error: 'Not found or not yours' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/:slug/posts/:id
router.delete('/:slug/posts/:id', auth, requireMember, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM community_posts WHERE id=$1 AND author_id=$2 AND community=$3`,
      [req.params.id, req.user.id, req.params.slug]
    );
    if (!rowCount) return res.status(404).json({ error: 'Not found or not yours' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/:slug/posts/:id/like
router.post('/:slug/posts/:id/like', auth, requireMember, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `INSERT INTO community_likes (post_id, user_id) VALUES ($1,$2)
       ON CONFLICT (post_id, user_id) DO NOTHING`,
      [req.params.id, req.user.id]
    );
    let liked = true;
    if (!rowCount) {
      await db.query(`DELETE FROM community_likes WHERE post_id=$1 AND user_id=$2`,
        [req.params.id, req.user.id]);
      liked = false;
    }
    const { rows: [{ count }] } = await db.query(
      `SELECT COUNT(*)::int AS count FROM community_likes WHERE post_id=$1`, [req.params.id]
    );

    // notify post author if this is a new like (not unlike) and not self-like
    if (liked) {
      const { rows: [post] } = await db.query(
        `SELECT author_id, title, body FROM community_posts WHERE id=$1`, [req.params.id]
      );
      if (post && post.author_id !== req.user.id) {
        const likerName = await senderName(req.user.id);
        const preview = post.title || post.body?.slice(0, 50) || 'your post';
        await createNotification(
          post.author_id,
          'community_like',
          `${likerName} liked your post`,
          `"${preview}"`,
          { post_id: req.params.id, community: req.params.slug }
        );
      }
    }

    res.json({ liked, likes: count });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/community/:slug/posts/:id/comments
router.get('/:slug/posts/:id/comments', auth, requireMember, async (req, res) => {
  try {
    const allIds = await findAllVersionIds(req.params.id);

    const { rows } = await db.query(
      `SELECT cc.id, cc.body, cc.media_url, cc.created_at, cc.reply_to_id,
         cc.author_id,
         cc.author_id=$2 AS is_mine,
         COALESCE(ip.name,sp.name,np.name) AS author_name,
         COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS author_photo,
         hm.community AS home_community,
         rc.body AS reply_to_body,
         COALESCE(rip.name,rsp.name,rnp.name) AS reply_to_author_name,
         (SELECT COUNT(*)::int FROM community_comment_likes cl WHERE cl.comment_id=cc.id) AS likes,
         EXISTS(SELECT 1 FROM community_comment_likes cl WHERE cl.comment_id=cc.id AND cl.user_id=$2) AS liked
       FROM community_comments cc
       JOIN users u ON u.id=cc.author_id
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       LEFT JOIN community_comments rc ON rc.id = cc.reply_to_id
       LEFT JOIN users ru ON ru.id = rc.author_id
       LEFT JOIN investor_profiles rip ON rip.user_id = ru.id
       LEFT JOIN startup_profiles  rsp ON rsp.user_id = ru.id
       LEFT JOIN newbie_profiles   rnp ON rnp.user_id = ru.id
       WHERE cc.post_id = ANY($1) AND cc.flagged=FALSE
       ORDER BY cc.created_at`,
      [allIds, req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/:slug/posts/:id/comments
router.post('/:slug/posts/:id/comments', auth, requireMember, async (req, res) => {
  const { body, media_url, reply_to_id } = req.body;
  if (!body?.trim() && !media_url) return res.status(400).json({ error: 'body or media required' });
  try {
    const effectiveId = await resolveCanonicalId(req.params.id);

    const { rows: [c] } = await db.query(
      `INSERT INTO community_comments (post_id, author_id, body, media_url, reply_to_id) VALUES ($1,$2,$3,$4,$5)
       RETURNING id, body, media_url, created_at, reply_to_id`,
      [effectiveId, req.user.id, body?.trim()||'', media_url||null, reply_to_id||null]
    );
    const name = await senderName(req.user.id);
    const { rows: [cph] } = await db.query(
      `SELECT COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS photo
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       WHERE u.id=$1`, [req.user.id]
    );

    // notify post author (if not self-comment)
    const { rows: [post] } = await db.query(
      `SELECT author_id, title FROM community_posts WHERE id=$1`, [req.params.id]
    );
    if (post && post.author_id !== req.user.id) {
      await createNotification(
        post.author_id,
        'community_comment',
        `${name} commented on your post`,
        body.trim().slice(0, 100),
        { post_id: req.params.id, community: req.params.slug }
      );
    }

    res.status(201).json({ ...c, author_name: name, author_photo: cph?.photo || null, author_id: req.user.id, is_mine: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/:slug/comments/:id/like
router.post('/:slug/comments/:id/like', auth, async (req, res) => {
  try {
    const existing = await db.query(
      `SELECT 1 FROM community_comment_likes WHERE comment_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    let liked;
    if (existing.rows.length) {
      await db.query(`DELETE FROM community_comment_likes WHERE comment_id=$1 AND user_id=$2`, [req.params.id, req.user.id]);
      liked = false;
    } else {
      await db.query(`INSERT INTO community_comment_likes (comment_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [req.params.id, req.user.id]);
      liked = true;
    }
    const { rows: [{ count }] } = await db.query(
      `SELECT COUNT(*)::int AS count FROM community_comment_likes WHERE comment_id=$1`, [req.params.id]
    );
    res.json({ liked, likes: count });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/:slug/comments/:id
router.delete('/:slug/comments/:id', auth, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM community_comments WHERE id=$1 AND author_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Not found or not yours' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Private Groups ────────────────────────────────────────────────

// GET /api/community/groups  — my groups
router.get('/groups/list', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT pg.id, pg.name, pg.description, pg.created_at,
         gm.role AS my_role,
         (SELECT COUNT(*)::int FROM group_members gm2 WHERE gm2.group_id=pg.id) AS member_count,
         (SELECT content FROM community_chat_messages cm
          WHERE cm.group_id=pg.id ORDER BY cm.created_at DESC LIMIT 1) AS last_message
       FROM group_members gm
       JOIN private_groups pg ON pg.id=gm.group_id
       WHERE gm.user_id=$1
       ORDER BY pg.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/groups/create
router.post('/groups/create', auth, async (req, res) => {
  const { name, description, invite_user_ids } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'name required' });
  try {
    const { rows: [group] } = await db.query(
      `INSERT INTO private_groups (name, description, created_by) VALUES ($1,$2,$3)
       RETURNING id, name, description, created_at`,
      [name.trim(), description?.trim()||null, req.user.id]
    );
    // creator is admin
    await db.query(
      `INSERT INTO group_members (group_id, user_id, role) VALUES ($1,$2,'admin')`,
      [group.id, req.user.id]
    );
    // invite others
    const ids = (invite_user_ids || []).filter(id => id !== req.user.id);
    for (const uid of ids) {
      await db.query(
        `INSERT INTO group_members (group_id, user_id) VALUES ($1,$2)
         ON CONFLICT DO NOTHING`, [group.id, uid]
      );
      getIO().to(`user:${uid}`).emit('community:group_invite', {
        group_id: group.id, group_name: group.name,
      });
    }
    res.status(201).json(group);
  } catch (err) {
    console.error('[GROUP CREATE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/community/groups/:id
router.get('/groups/:id', auth, async (req, res) => {
  try {
    const { rows: [group] } = await db.query(
      `SELECT pg.*, gm.role AS my_role
       FROM private_groups pg
       JOIN group_members gm ON gm.group_id=pg.id AND gm.user_id=$2
       WHERE pg.id=$1`,
      [req.params.id, req.user.id]
    );
    if (!group) return res.status(404).json({ error: 'Group not found or not a member' });

    const { rows: members } = await db.query(
      `SELECT u.id AS user_id, gm.role,
         COALESCE(ip.name,sp.name,np.name) AS name,
         hm.community AS home_community
       FROM group_members gm
       JOIN users u ON u.id=gm.user_id
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       WHERE gm.group_id=$1`,
      [req.params.id]
    );
    res.json({ ...group, members });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/community/groups/:id — update group name, description, photo_url (admin only)
router.put('/groups/:id', auth, async (req, res) => {
  const { name, description, photo_url } = req.body;
  if (!name && !description && !photo_url) return res.status(400).json({ error: 'Nothing to update' });
  try {
    const { rows: [me] } = await db.query(
      `SELECT role FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!me) return res.status(403).json({ error: 'Not a member' });
    if (me.role !== 'admin') return res.status(403).json({ error: 'Admins only' });

    const sets = [];
    const vals = [];
    let idx = 1;
    if (name)        { sets.push(`name=$${idx++}`);        vals.push(name); }
    if (description) { sets.push(`description=$${idx++}`); vals.push(description); }
    if (photo_url)   { sets.push(`photo_url=$${idx++}`);   vals.push(photo_url); }
    vals.push(req.params.id);

    const { rows: [updated] } = await db.query(
      `UPDATE private_groups SET ${sets.join(',')} WHERE id=$${idx} RETURNING *`,
      vals
    );
    res.json(updated);
  } catch (err) {
    console.error('[GROUP UPDATE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/groups/:id/invite — send a join request (pending until accepted)
router.post('/groups/:id/invite', auth, async (req, res) => {
  const { user_id } = req.body;
  if (!user_id) return res.status(400).json({ error: 'user_id required' });
  try {
    const { rows: [me] } = await db.query(
      `SELECT role FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!me) return res.status(403).json({ error: 'Not a group member' });

    // already a member?
    const { rows: [existing] } = await db.query(
      `SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, user_id]
    );
    if (existing) return res.status(409).json({ error: 'Already a member' });

    const { rows: [group] } = await db.query(
      `SELECT name, created_by FROM private_groups WHERE id=$1`, [req.params.id]
    );
    const { rows: [inviterProfile] } = await db.query(
      `SELECT COALESCE(ip.name,sp.name,np.name,u.email) AS name
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       WHERE u.id=$1`, [req.user.id]
    );

    // upsert pending invite
    const { rows: [invite] } = await db.query(
      `INSERT INTO group_invites (group_id, inviter_id, invitee_id, status)
       VALUES ($1,$2,$3,'pending')
       ON CONFLICT (group_id, invitee_id) DO UPDATE SET status='pending', inviter_id=$2, created_at=NOW()
       RETURNING id`,
      [req.params.id, req.user.id, user_id]
    );

    const inviterName = inviterProfile?.name || 'Someone';
    getIO().to(`user:${user_id}`).emit('community:group_invite_request', {
      invite_id: invite.id,
      group_id: req.params.id,
      group_name: group?.name,
      inviter_name: inviterName,
    });
    // Push notification so offline users receive the invite
    createNotification(user_id, 'group_invite', `Group invite from ${inviterName}`,
      `${inviterName} invited you to join "${group?.name}"`,
      { invite_id: invite.id, group_id: req.params.id }
    );
    res.json({ ok: true, invite_id: invite.id });
  } catch (err) {
    console.error('[GROUP INVITE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/groups/invites/:inviteId/accept
router.post('/groups/invites/:inviteId/accept', auth, async (req, res) => {
  try {
    const { rows: [invite] } = await db.query(
      `UPDATE group_invites SET status='accepted' WHERE id=$1 AND invitee_id=$2 AND status='pending' RETURNING *`,
      [req.params.inviteId, req.user.id]
    );
    if (!invite) return res.status(404).json({ error: 'Invite not found or already handled' });

    await db.query(
      `INSERT INTO group_members (group_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [invite.group_id, req.user.id]
    );
    const { rows: [group] } = await db.query(
      `SELECT name FROM private_groups WHERE id=$1`, [invite.group_id]
    );
    // notify inviter
    getIO().to(`user:${invite.inviter_id}`).emit('community:group_invite_accepted', {
      group_id: invite.group_id, group_name: group?.name,
    });
    res.json({ ok: true, group_id: invite.group_id });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/groups/invites/:inviteId/decline
router.post('/groups/invites/:inviteId/decline', auth, async (req, res) => {
  try {
    await db.query(
      `UPDATE group_invites SET status='declined' WHERE id=$1 AND invitee_id=$2`,
      [req.params.inviteId, req.user.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/groups/:id/leave
router.delete('/groups/:id/leave', auth, async (req, res) => {
  try {
    const { rows: [group] } = await db.query(
      `SELECT created_by FROM private_groups WHERE id=$1`, [req.params.id]
    );
    if (group?.created_by === req.user.id) {
      return res.status(403).json({ error: 'Creator cannot leave — delete the group instead' });
    }
    await db.query(
      `DELETE FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/groups/:id — delete group (creator only)
router.delete('/groups/:id', auth, async (req, res) => {
  try {
    const { rows: [group] } = await db.query(
      `SELECT created_by FROM private_groups WHERE id=$1`, [req.params.id]
    );
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (group.created_by !== req.user.id) return res.status(403).json({ error: 'Only the group creator can delete this group' });

    await db.query(`DELETE FROM community_chat_messages WHERE group_id=$1`, [req.params.id]);
    await db.query(`DELETE FROM group_members WHERE group_id=$1`, [req.params.id]);
    await db.query(`DELETE FROM group_invites WHERE group_id=$1`, [req.params.id]);
    await db.query(`DELETE FROM private_groups WHERE id=$1`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[GROUP DELETE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/community/groups/:id/chat
router.get('/groups/:id/chat', auth, async (req, res) => {
  try {
    const { rows: [me] } = await db.query(
      `SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!me) return res.status(403).json({ error: 'Not a member' });
    const { rows } = await db.query(
      `SELECT m.id, m.content, m.media_url, m.created_at, m.reply_to_id,
         u.id AS sender_id,
         COALESCE(ip.name,sp.name,np.name) AS sender_name,
         COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS sender_photo,
         hm.community AS home_community,
         rm.content AS reply_to_content,
         COALESCE(rip.name,rsp.name,rnp.name) AS reply_to_sender_name
       FROM community_chat_messages m
       JOIN users u ON u.id=m.sender_id
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       LEFT JOIN community_memberships hm ON hm.user_id=u.id AND hm.is_home=TRUE
       LEFT JOIN community_chat_messages rm ON rm.id = m.reply_to_id
       LEFT JOIN users ru ON ru.id = rm.sender_id
       LEFT JOIN investor_profiles rip ON rip.user_id = ru.id
       LEFT JOIN startup_profiles  rsp ON rsp.user_id = ru.id
       LEFT JOIN newbie_profiles   rnp ON rnp.user_id = ru.id
       WHERE m.group_id=$1
       ORDER BY m.created_at DESC LIMIT 100`,
      [req.params.id]
    );
    res.json(rows.reverse());
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/groups/:id/chat
router.post('/groups/:id/chat', auth, async (req, res) => {
  const { content, media_url, reply_to_id } = req.body;
  if (!content?.trim() && !media_url) return res.status(400).json({ error: 'content or media required' });
  try {
    const { rows: [me] } = await db.query(
      `SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!me) return res.status(403).json({ error: 'Not a member' });
    const { rows: [msg] } = await db.query(
      `INSERT INTO community_chat_messages (group_id, sender_id, content, media_url, reply_to_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, content, media_url, created_at, reply_to_id`,
      [req.params.id, req.user.id, content?.trim() || '', media_url || null, reply_to_id || null]
    );
    const name = await senderName(req.user.id);
    const { rows: [hm] } = await db.query(
      `SELECT community AS home_community FROM community_memberships WHERE user_id=$1 AND is_home=TRUE`,
      [req.user.id]
    );
    const { rows: [ph] } = await db.query(
      `SELECT COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS sender_photo
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       WHERE u.id=$1`, [req.user.id]
    );
    let grp_reply_content = null;
    let grp_reply_sender_name = null;
    if (reply_to_id) {
      const { rows: [rMsg] } = await db.query(
        `SELECT m.content, COALESCE(ip.name,sp.name,np.name) AS sender_name
         FROM community_chat_messages m
         JOIN users ru ON ru.id = m.sender_id
         LEFT JOIN investor_profiles ip ON ip.user_id=ru.id
         LEFT JOIN startup_profiles  sp ON sp.user_id=ru.id
         LEFT JOIN newbie_profiles   np ON np.user_id=ru.id
         WHERE m.id=$1`, [reply_to_id]
      );
      if (rMsg) { grp_reply_content = rMsg.content; grp_reply_sender_name = rMsg.sender_name; }
    }
    const full = { ...msg, sender_id: req.user.id, sender_name: name, media_url: msg.media_url, sender_photo: ph?.sender_photo || null, reply_to_content: grp_reply_content, reply_to_sender_name: grp_reply_sender_name, ...hm };
    getIO().to(`group:${req.params.id}`).emit('community:message', { group_id: req.params.id, message: full });
    res.status(201).json(full);

    // Notify all other group members (non-blocking)
    setImmediate(async () => {
      try {
        const { rows: [grp] } = await db.query(`SELECT name FROM private_groups WHERE id=$1`, [req.params.id]);
        const { rows: members } = await db.query(
          `SELECT user_id FROM group_members WHERE group_id=$1 AND user_id != $2`,
          [req.params.id, req.user.id]
        );
        const notifTitle = (media_url && !content?.trim())
          ? `${name} sent a photo in ${grp?.name || 'a group'}`
          : `${name} in ${grp?.name || 'a group'}: ${(content?.trim() || '').slice(0, 60)}`;
        for (const { user_id } of members) {
          await createNotification(user_id, 'group_message', notifTitle, '', { group_id: req.params.id });
        }
      } catch {}
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/groups/:id/chat/:msgId
router.delete('/groups/:id/chat/:msgId', auth, async (req, res) => {
  try {
    const { rows: [me] } = await db.query(
      `SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!me) return res.status(403).json({ error: 'Not a member' });
    const { rowCount } = await db.query(
      `DELETE FROM community_chat_messages WHERE id=$1 AND sender_id=$2 AND group_id=$3`,
      [req.params.msgId, req.user.id, req.params.id]
    );
    if (!rowCount) return res.status(403).json({ error: 'Not found or not yours' });
    getIO().to(`group:${req.params.id}`).emit('community:message_deleted', { message_id: parseInt(req.params.msgId) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/community/groups/invites/pending — my pending group invites
router.get('/groups/invites/pending', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT gi.id AS invite_id, gi.group_id, gi.created_at,
         pg.name AS group_name, pg.photo_url AS group_photo,
         COALESCE(ip.name,sp.name,np.name,u.email) AS inviter_name,
         COALESCE(ip.photo_url,sp.photo_url,np.photo_url) AS inviter_photo
       FROM group_invites gi
       JOIN private_groups pg ON pg.id=gi.group_id
       JOIN users u ON u.id=gi.inviter_id
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       WHERE gi.invitee_id=$1 AND gi.status='pending'
       ORDER BY gi.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Calls ─────────────────────────────────────────────────────────

// POST /api/community/calls/initiate  { callee_id }
router.post('/calls/initiate', auth, async (req, res) => {
  const { callee_id } = req.body;
  if (!callee_id) return res.status(400).json({ error: 'callee_id required' });
  if (callee_id === req.user.id) return res.status(400).json({ error: 'Cannot call yourself' });
  try {
    const roomName = `stc-${req.user.id.slice(0,8)}-${Date.now().toString(36)}`;
    let roomUrl, callerToken, calleeToken;
    try {
      const room = await createMeetingRoom(roomName);
      roomUrl = room.url;
      const callerName = await senderName(req.user.id);
      const calleeName = await senderName(callee_id);
      callerToken = await createMeetingToken(roomName, callerName);
      calleeToken = await createMeetingToken(roomName, calleeName);
    } catch (e) {
      return res.status(502).json({ error: 'Failed to create call room' });
    }

    const { rows: [call] } = await db.query(
      `INSERT INTO community_calls
         (caller_id, callee_id, daily_room_name, daily_room_url, caller_token, callee_token)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, status, created_at`,
      [req.user.id, callee_id, roomName, roomUrl, callerToken, calleeToken]
    );

    const callerName = await senderName(req.user.id);
    getIO().to(`user:${callee_id}`).emit('call:incoming', {
      call_id:     call.id,
      caller_id:   req.user.id,
      caller_name: callerName,
      room_url:    roomUrl,
      token:       calleeToken,
    });

    res.status(201).json({
      call_id:  call.id,
      room_url: roomUrl,
      token:    callerToken,
    });
  } catch (err) {
    console.error('[CALL INITIATE]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/calls/:id/accept
router.post('/calls/:id/accept', auth, async (req, res) => {
  try {
    const { rows: [call] } = await db.query(
      `UPDATE community_calls SET status='active', started_at=NOW()
       WHERE id=$1 AND callee_id=$2 AND status='ringing'
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!call) return res.status(404).json({ error: 'Call not found' });
    getIO().to(`user:${call.caller_id}`).emit('call:accepted', {
      call_id:  call.id,
      room_url: call.daily_room_url,
      token:    call.caller_token,
    });
    res.json({ room_url: call.daily_room_url, token: call.callee_token });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/calls/:id/decline
router.post('/calls/:id/decline', auth, async (req, res) => {
  try {
    const { rows: [call] } = await db.query(
      `UPDATE community_calls SET status='declined', ended_at=NOW()
       WHERE id=$1 AND callee_id=$2 AND status='ringing'
       RETURNING caller_id`,
      [req.params.id, req.user.id]
    );
    if (!call) return res.status(404).json({ error: 'Call not found' });
    getIO().to(`user:${call.caller_id}`).emit('call:declined', { call_id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/calls/:id/end
router.post('/calls/:id/end', auth, async (req, res) => {
  try {
    const { rows: [call] } = await db.query(
      `UPDATE community_calls SET status='ended', ended_at=NOW()
       WHERE id=$1 AND (caller_id=$2 OR callee_id=$2)
       RETURNING caller_id, callee_id`,
      [req.params.id, req.user.id]
    );
    if (!call) return res.status(404).json({ error: 'Call not found' });
    const other = call.caller_id === req.user.id ? call.callee_id : call.caller_id;
    if (other) getIO().to(`user:${other}`).emit('call:ended', { call_id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/community/groups/:id/call/start  — start group call
router.post('/groups/:id/call/start', auth, async (req, res) => {
  try {
    const { rows: [me] } = await db.query(
      `SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2`,
      [req.params.id, req.user.id]
    );
    if (!me) return res.status(403).json({ error: 'Not a member' });

    const roomName = `stg-${req.params.id.slice(0,8)}-${Date.now().toString(36)}`;
    const room = await createMeetingRoom(roomName);
    const callerName = await senderName(req.user.id);
    const token = await createMeetingToken(roomName, callerName);

    const { rows: [call] } = await db.query(
      `INSERT INTO community_calls (caller_id, group_id, daily_room_name, daily_room_url, caller_token, status)
       VALUES ($1,$2,$3,$4,$5,'active') RETURNING id`,
      [req.user.id, req.params.id, roomName, room.url, token]
    );

    const { rows: members } = await db.query(
      `SELECT user_id FROM group_members WHERE group_id=$1 AND user_id!=$2`,
      [req.params.id, req.user.id]
    );
    const io = getIO();
    for (const m of members) {
      const memberName = await senderName(m.user_id);
      const memberToken = await createMeetingToken(roomName, memberName);
      io.to(`user:${m.user_id}`).emit('call:group_started', {
        call_id:   call.id,
        group_id:  req.params.id,
        room_url:  room.url,
        token:     memberToken,
        caller_name: callerName,
      });
    }
    res.json({ call_id: call.id, room_url: room.url, token });
  } catch (err) {
    console.error('[GROUP CALL]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/community/:slug/chat/:msgId — delete own community chat message
router.delete('/:slug/chat/:msgId', auth, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM community_chat_messages WHERE id=$1 AND sender_id=$2 AND community=$3`,
      [req.params.msgId, req.user.id, req.params.slug]
    );
    if (!rowCount) return res.status(403).json({ error: 'Not found or not yours' });
    getIO().to(`community:${req.params.slug}`).emit('community:message_deleted', { message_id: parseInt(req.params.msgId), community: req.params.slug });
    res.json({ ok: true });
  } catch { res.status(500).json({ error: 'Server error' }); }
});

// DELETE /api/community/groups/:id/chat/:msgId — delete own group chat message
router.delete('/groups/:id/chat/:msgId', auth, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM community_chat_messages WHERE id=$1 AND sender_id=$2 AND group_id=$3`,
      [req.params.msgId, req.user.id, req.params.id]
    );
    if (!rowCount) return res.status(403).json({ error: 'Not found or not yours' });
    getIO().to(`group:${req.params.id}`).emit('group:message_deleted', { message_id: parseInt(req.params.msgId), group_id: parseInt(req.params.id) });
    res.json({ ok: true });
  } catch { res.status(500).json({ error: 'Server error' }); }
});

// GET /api/community/groups/invites/pending — pending group invites for me
router.get('/groups/invites/pending', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT gi.id AS invite_id, gi.group_id, gi.created_at,
         pg.name AS group_name, pg.photo_url AS group_photo,
         COALESCE(ip.name,sp.name,np.name,u.email) AS inviter_name
       FROM group_invites gi
       JOIN private_groups pg ON pg.id=gi.group_id
       JOIN users u ON u.id=gi.inviter_id
       LEFT JOIN investor_profiles ip ON ip.user_id=u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id=u.id
       LEFT JOIN newbie_profiles   np ON np.user_id=u.id
       WHERE gi.invitee_id=$1 AND gi.status='pending'
       ORDER BY gi.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch { res.status(500).json({ error: 'Server error' }); }
});

module.exports = router;
