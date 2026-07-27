require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const db = require('./src/db');

const authRoutes          = require('./src/routes/auth');
const startupRoutes       = require('./src/routes/startups');
const investorRoutes      = require('./src/routes/investors');
const matchRoutes         = require('./src/routes/matches');
const messageRoutes       = require('./src/routes/messages');
const adminRoutes         = require('./src/routes/admin');
const sessionRoutes       = require('./src/routes/sessions');
const notificationRoutes  = require('./src/routes/notifications');
const videoRoutes         = require('./src/routes/video');
const reviewRoutes        = require('./src/routes/reviews');
const communityRoutes     = require('./src/routes/community');
const newbieRoutes        = require('./src/routes/newbies');
const directRoutes        = require('./src/routes/direct');
const waitlistRoutes      = require('./src/routes/waitlist');
const contactRoutes          = require('./src/routes/contact');
const connectRequestRoutes   = require('./src/routes/connect-requests');
const pushRoutes          = require('./src/routes/push');
const searchRoutes        = require('./src/routes/search');
const usersRoutes         = require('./src/routes/users');
const initSocket          = require('./src/socket');

const app        = express();
const httpServer = http.createServer(app);

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (origin === 'http://localhost:3000') return true;
  if (origin === (process.env.CLIENT_URL || '')) return true;
  if (origin.endsWith('.trycloudflare.com')) return true;
  if (origin.endsWith('.ngrok-free.app')) return true;
  if (origin.endsWith('.ngrok-free.dev')) return true;
  if (origin.endsWith('.vercel.app')) return true;
  return false;
};

const corsOptions = {
  origin: (origin, cb) => cb(null, isAllowedOrigin(origin)),
  credentials: true,
};

const io = new Server(httpServer, {
  cors: corsOptions,
  maxHttpBufferSize: 25 * 1024 * 1024, // 25MB — allows audio/video data URLs
});

app.use(cors(corsOptions));
app.use(express.json({ limit: '20mb' }));

// Initialise socket FIRST so getIO() works inside route handlers
initSocket(io);
app.set('io', io);

app.use('/api/auth',          authRoutes);
app.use('/api/startups',      startupRoutes);
app.use('/api/investors',     investorRoutes);
app.use('/api/matches',       matchRoutes);
app.use('/api/messages',      messageRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/sessions',      sessionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/video',         videoRoutes);
app.use('/api/reviews',       reviewRoutes);
app.use('/api/community',     communityRoutes);
app.use('/api/newbies',       newbieRoutes);
app.use('/api/direct',        directRoutes);
app.use('/api/waitlist',      waitlistRoutes);
app.use('/api/contact',          contactRoutes);
app.use('/api/connect-requests', connectRequestRoutes);
app.use('/api/push',          pushRoutes);
app.use('/api/search',        searchRoutes);
app.use('/api/users',         usersRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

async function start() {
  // Idempotent schema patch — runs on every deploy, safe to repeat
  await db.query(
    `ALTER TABLE community_posts ADD COLUMN IF NOT EXISTS canonical_post_id INTEGER`
  ).catch(err => console.error('[SCHEMA PATCH]', err.message));

  await db.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token      TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      used       BOOLEAN NOT NULL DEFAULT FALSE,
      UNIQUE (user_id)
    )
  `).catch(err => console.error('[SCHEMA password_reset_tokens]', err.message));

  await db.query(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      endpoint   TEXT NOT NULL,
      keys       JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (user_id, endpoint)
    )
  `).catch(err => console.error('[SCHEMA push_subscriptions]', err.message));

  await db.query(`
    CREATE TABLE IF NOT EXISTS group_invites (
      id          SERIAL PRIMARY KEY,
      group_id    INTEGER NOT NULL REFERENCES private_groups(id) ON DELETE CASCADE,
      inviter_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      invitee_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status      TEXT NOT NULL DEFAULT 'pending',
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (group_id, invitee_id)
    )
  `).catch(err => console.error('[SCHEMA group_invites]', err.message));

  // Backfill canonical_post_id for existing cross-posts that predate the column
  await db.query(`
    UPDATE community_posts cp
    SET canonical_post_id = orig.id
    FROM community_posts orig
    WHERE cp.canonical_post_id IS NULL
      AND cp.source_community IS NOT NULL
      AND cp.community != cp.source_community
      AND orig.community = cp.source_community
      AND orig.author_id = cp.author_id
      AND orig.body = cp.body
      AND ABS(EXTRACT(EPOCH FROM (orig.created_at - cp.created_at))) < 10
  `).catch(err => console.error('[BACKFILL canonical_post_id]', err.message));

  const PORT = process.env.PORT || 4000;
  httpServer.listen(PORT, () => console.log(`StarTalk server running on port ${PORT}`));
}

start();
