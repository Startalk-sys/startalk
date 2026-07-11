/**
 * Daily.co API helper — no extra dependencies, uses built-in https.
 */
const https = require('https');

const PITCH_DURATION_SECS = 120;
const BUFFER_SECS         = 3600; // 1 hour buffer for joining/setup
const ROOM_LIFETIME_SECS  = PITCH_DURATION_SECS + BUFFER_SECS;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: 'api.daily.co',
      path: `/v1${path}`,
      method,
      headers: {
        Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
        'Content-Type': 'application/json',
        ...(data && { 'Content-Length': Buffer.byteLength(data) }),
      },
    };
    const req = https.request(opts, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, data: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function createRoom(name) {
  const exp = Math.floor(Date.now() / 1000) + ROOM_LIFETIME_SECS;
  const { status, data } = await request('POST', '/rooms', {
    name,
    properties: {
      max_participants:   2,
      exp,
      eject_at_room_exp: true,
      enable_screenshare: false,
      enable_chat:        false,
      start_video_off:    false,
      start_audio_off:    false,
    },
  });
  if (status !== 200) throw new Error(`Daily createRoom failed: ${JSON.stringify(data)}`);
  return data; // { id, name, url, ... }
}

async function createToken(roomName, userName, isOwner = false) {
  const exp = Math.floor(Date.now() / 1000) + ROOM_LIFETIME_SECS;
  const { status, data } = await request('POST', '/meeting-tokens', {
    properties: {
      room_name:  roomName,
      user_name:  userName,
      is_owner:   isOwner,
      exp,
    },
  });
  if (status !== 200) throw new Error(`Daily createToken failed: ${JSON.stringify(data)}`);
  return data.token;
}

async function deleteRoom(name) {
  const { status } = await request('DELETE', `/rooms/${name}`);
  // 200 = deleted, 404 = already gone — both are fine
  return status === 200 || status === 404;
}

// Meeting room — no auto-eject, up to 10 participants, expires in 24 h
async function createMeetingRoom(name) {
  const exp = Math.floor(Date.now() / 1000) + 86400; // 24 hours
  const { status, data } = await request('POST', '/rooms', {
    name,
    properties: {
      max_participants:   10,
      exp,
      eject_at_room_exp: false,
      enable_screenshare: true,
      enable_chat:        true,
      start_video_off:    false,
      start_audio_off:    false,
    },
  });
  if (status !== 200) throw new Error(`Daily createMeetingRoom failed: ${JSON.stringify(data)}`);
  return data;
}

// Long-lived token for meeting rooms (24 h)
async function createMeetingToken(roomName, userName) {
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const { status, data } = await request('POST', '/meeting-tokens', {
    properties: { room_name: roomName, user_name: userName, exp },
  });
  if (status !== 200) throw new Error(`Daily createMeetingToken failed: ${JSON.stringify(data)}`);
  return data.token;
}

// Get existing room or create a new one (for instant calls)
async function getOrCreateCallRoom(name) {
  const check = await request('GET', `/rooms/${name}`);
  if (check.status === 200) return check.data;
  const exp = Math.floor(Date.now() / 1000) + 7200; // 2 hours
  const create = await request('POST', '/rooms', {
    name,
    properties: { max_participants: 2, exp, enable_screenshare: false, enable_chat: false, start_video_off: false, start_audio_off: false },
  });
  if (create.status !== 200) throw new Error(`Daily getOrCreateCallRoom failed: ${JSON.stringify(create.data)}`);
  return create.data;
}

module.exports = {
  createRoom, createToken, deleteRoom,
  createMeetingRoom, createMeetingToken,
  getOrCreateCallRoom,
  PITCH_DURATION_SECS,
};
