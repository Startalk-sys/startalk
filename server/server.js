require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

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

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => console.log(`StarTalk server running on port ${PORT}`));
