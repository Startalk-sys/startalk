const router  = require('express').Router();
const db      = require('../db');
const auth    = require('../middleware/auth');
const { createRoom, createToken, deleteRoom, getOrCreateCallRoom, createMeetingToken, PITCH_DURATION_SECS } = require('../lib/daily');
const { getIO } = require('../socket');
const { autoStartVideo } = require('../lib/sessionInvites');
const { createPendingReviews, hasPendingReviews } = require('../lib/reviews');

// ── POST /api/video/room ─────────────────────────────────────────
// Investor starts the 120-second pitch with a specific accepted founder.
router.post('/room', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Investors only' });

  const { session_id, invite_id } = req.body;
  if (!session_id || !invite_id)
    return res.status(400).json({ error: 'session_id and invite_id required' });

  try {
    // Block if investor has pending reviews from previous sessions
    const locked = await hasPendingReviews(req.user.id);
    if (locked) return res.status(403).json({
      error: 'You have pending reviews to submit before starting a new pitch.',
      locked: true,
    });

    // Verify session belongs to this investor
    const { rows: [session] } = await db.query(
      `SELECT s.*, ip.name AS investor_name, ip.user_id AS investor_user_id
       FROM sessions s
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE s.id = $1 AND ip.user_id = $2`,
      [session_id, req.user.id]
    );
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Verify invite is accepted and belongs to this session
    const { rows: [invite] } = await db.query(
      `SELECT si.*, sp.name AS founder_name
       FROM session_invites si
       LEFT JOIN startup_profiles sp ON sp.user_id = si.founder_user_id
       WHERE si.id = $1 AND si.session_id = $2 AND si.status = 'accepted'`,
      [invite_id, session_id]
    );
    if (!invite) return res.status(404).json({ error: 'Invite not found or founder has not accepted' });

    // If already has a room (re-join), verify it still exists on Daily.co
    if (invite.video_room_url && invite.video_room_name) {
      try {
        const investorToken = await createToken(
          invite.video_room_name,
          `${session.investor_name || 'Investor'}`,
          true
        );
        return res.json({
          room_url:        invite.video_room_url,
          room_name:       invite.video_room_name,
          token:           investorToken,
          duration_seconds: PITCH_DURATION_SECS,
        });
      } catch {
        // Token creation failed — room likely expired, fall through to create a new one
        await db.query(
          `UPDATE session_invites SET video_room_name=NULL, video_room_url=NULL WHERE id=$1`,
          [invite_id]
        );
      }
    }

    // Create Daily.co room — name must be unique + URL-safe
    const roomName = `st-${invite_id.replace(/-/g, '').slice(0, 16)}-${Date.now().toString(36)}`;
    const room = await createRoom(roomName);

    const founderName    = invite.founder_name || 'Founder';
    const investorName   = session.investor_name || 'Investor';
    const investorToken  = await createToken(roomName, `${investorName}`, true);
    const founderToken   = await createToken(roomName, `${founderName}`, false);

    // Save video details to DB
    await db.query(
      `UPDATE session_invites
       SET video_room_name = $1, video_room_url = $2, video_started_at = NOW()
       WHERE id = $3`,
      [roomName, room.url, invite_id]
    );

    // Push to founder — wherever they are in the app
    getIO()
      .to(`user:${invite.founder_user_id}`)
      .emit('pitch:your_turn', {
        invite_id,
        session_id,
        room_url:      room.url,
        token:         founderToken,
        investor_name: investorName,
        duration_secs: PITCH_DURATION_SECS,
      });

    res.json({
      room_url:        room.url,
      room_name:       roomName,
      token:           investorToken,
      duration_seconds: PITCH_DURATION_SECS,
      founder_name:    founderName,
    });
  } catch (err) {
    console.error('[VIDEO ROOM ERROR]', err.message);
    res.status(500).json({ error: err.message || 'Failed to create video room' });
  }
});

// ── PATCH /api/video/:roomName/end ───────────────────────────────
// Called when the 120s timer expires OR investor clicks Stop.
// decision: 'invite' | 'pass' | 'stop_all'
router.patch('/:roomName/end', auth, async (req, res) => {
  if (req.user.role !== 'investor')
    return res.status(403).json({ error: 'Investors only' });

  const { invite_id, decision } = req.body;
  if (!invite_id || !['invite', 'pass', 'stop_all'].includes(decision))
    return res.status(400).json({ error: "decision must be 'invite', 'pass', or 'stop_all'" });

  try {
    // Delete Daily room (non-fatal if already gone)
    await deleteRoom(req.params.roomName).catch(() => {});

    // Fetch invite + session info
    const { rows: [invite] } = await db.query(
      `SELECT si.*,
              s.investor_id,
              ip.user_id  AS investor_user_id,
              ip.name     AS investor_name,
              sp.id       AS startup_profile_id,
              sp.name     AS founder_name
       FROM session_invites si
       JOIN sessions s        ON si.session_id  = s.id
       JOIN investor_profiles ip ON s.investor_id = ip.id
       LEFT JOIN startup_profiles sp ON sp.user_id = si.founder_user_id
       WHERE si.id = $1 AND ip.user_id = $2`,
      [invite_id, req.user.id]
    );
    if (!invite) return res.status(404).json({ error: 'Invite not found' });

    const io = getIO();

    // ── stop_all: end the whole session ──────────────────────────
    if (decision === 'stop_all') {
      // Mark all remaining pending/accepted invites as stopped
      const { rows: remaining } = await db.query(
        `UPDATE session_invites
         SET status = 'stopped', investor_decision = 'stopped', video_ended_at = NOW()
         WHERE session_id = $1 AND status IN ('pending','accepted') AND id != $2
         RETURNING founder_user_id`,
        [invite.session_id, invite_id]
      );

      // Notify all waiting founders
      remaining.forEach(({ founder_user_id }) => {
        io.to(`user:${founder_user_id}`).emit('pitch:session_stopped', {
          session_id: invite.session_id,
          message: 'The investor has ended the session for today.',
        });
      });

      // Mark current invite too
      await db.query(
        `UPDATE session_invites
         SET status='completed', investor_decision='stopped', video_ended_at=NOW()
         WHERE id=$1`,
        [invite_id]
      );

      // Cancel the session
      await db.query(
        `UPDATE sessions SET status='cancelled', updated_at=NOW() WHERE id=$1`,
        [invite.session_id]
      );

      io.to(`user:${invite.founder_user_id}`).emit('pitch:ended', {
        invite_id,
        decision: 'stopped',
      });

      return res.json({ ok: true, decision: 'stop_all' });
    }

    // ── invite or pass ────────────────────────────────────────────
    // Mark this invite as completed
    await db.query(
      `UPDATE session_invites
       SET status='completed', investor_decision=$1, video_ended_at=NOW()
       WHERE id=$2`,
      [decision, invite_id]
    );

    // Increment meetings_completed on session
    await db.query(
      `UPDATE sessions SET meetings_completed = meetings_completed + 1, updated_at=NOW()
       WHERE id=$1`,
      [invite.session_id]
    );

    if (decision === 'invite') {
      // Create a match between investor and founder
      await db.query(
        `INSERT INTO matches (startup_id, investor_id, status)
         VALUES ($1, $2, 'accepted')
         ON CONFLICT (startup_id, investor_id) DO UPDATE SET status='accepted', updated_at=NOW()`,
        [invite.startup_profile_id, invite.investor_id]
      ).catch(() => {}); // ignore if match table has different schema

      io.to(`user:${invite.founder_user_id}`).emit('pitch:ended', {
        invite_id,
        decision: 'invite',
        message:  `${invite.investor_name} wants to connect! Check your Matches.`,
      });
    } else {
      // pass
      io.to(`user:${invite.founder_user_id}`).emit('pitch:ended', {
        invite_id,
        decision: 'pass',
        message:  'The investor passed. Thank you for your pitch.',
      });
    }

    // Create pending reviews for both parties (enforces the review lock)
    await createPendingReviews(
      invite.session_id, invite_id,
      invite.investor_user_id, invite.founder_user_id
    );

    // Notify both parties to go submit their review
    const reviewPrompt = { invite_id, session_id: invite.session_id, action: 'review_required' };
    io.to(`user:${invite.investor_user_id}`).emit('review:required', reviewPrompt);
    io.to(`user:${invite.founder_user_id}`).emit('review:required', reviewPrompt);

    // Notify investor's queue page to refresh
    io.to(`user:${invite.investor_user_id}`).emit('session:queue_update', {
      session_id: invite.session_id,
      action:     'pitch_completed',
      decision,
      invite_id,
    });

    // Notify all waiting founders their queue shifted
    const { rows: waiting } = await db.query(
      `SELECT founder_user_id FROM session_invites
       WHERE session_id=$1 AND status='accepted' AND video_started_at IS NULL`,
      [invite.session_id]
    );
    waiting.forEach(({ founder_user_id }) => {
      io.to(`user:${founder_user_id}`).emit('session:queue_update', {
        session_id: invite.session_id,
        action:     'pitch_completed',
      });
    });

    // Auto-start the next founder in queue (lowest queue_position, not yet in call)
    const { rows: [next] } = await db.query(
      `SELECT id AS invite_id, founder_user_id
       FROM session_invites
       WHERE session_id=$1 AND status='accepted' AND video_started_at IS NULL
       ORDER BY queue_position ASC NULLS LAST
       LIMIT 1`,
      [invite.session_id]
    );
    if (next) {
      setImmediate(() =>
        autoStartVideo(invite.session_id, next.invite_id, next.founder_user_id)
      );
    }

    res.json({ ok: true, decision });
  } catch (err) {
    console.error('[VIDEO END ERROR]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── POST /api/video/instant — instant call room for a direct conversation ──
router.post('/instant', auth, async (req, res) => {
  const { conversation_id } = req.body;
  if (!conversation_id) return res.status(400).json({ error: 'conversation_id required' });

  // Verify requester is a participant
  const { rows: [conv] } = await db.query(
    `SELECT * FROM direct_conversations WHERE id=$1 AND (user_a_id=$2 OR user_b_id=$2)`,
    [conversation_id, req.user.id]
  );
  if (!conv) return res.status(403).json({ error: 'Not part of this conversation' });

  try {
    const roomName = `call-${conversation_id.replace(/-/g, '').slice(0, 20)}`;
    const room = await getOrCreateCallRoom(roomName);

    // Resolve caller display name
    const { rows: [callerProfile] } = await db.query(
      `SELECT COALESCE(ip.name, sp.name, np.name) AS name
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
       LEFT JOIN newbie_profiles   np ON np.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    const callerName = callerProfile?.name || req.user.email;
    const callerToken = await createMeetingToken(roomName, callerName);

    // Resolve partner and notify them
    const partnerId = conv.user_a_id === req.user.id ? conv.user_b_id : conv.user_a_id;
    const { rows: [partnerProfile] } = await db.query(
      `SELECT COALESCE(ip.name, sp.name, np.name) AS name
       FROM users u
       LEFT JOIN investor_profiles ip ON ip.user_id = u.id
       LEFT JOIN startup_profiles  sp ON sp.user_id = u.id
       LEFT JOIN newbie_profiles   np ON np.user_id = u.id
       WHERE u.id = $1`,
      [partnerId]
    );
    const partnerName = partnerProfile?.name || '';
    const partnerToken = await createMeetingToken(roomName, partnerName);

    getIO().to(`user:${partnerId}`).emit('instant_call:incoming', {
      room_url: room.url,
      room_name: roomName,
      token: partnerToken,
      caller_name: callerName,
      conversation_id,
    });

    res.json({ room_url: room.url, room_name: roomName, token: callerToken, caller_name: callerName });
  } catch (err) {
    console.error('[INSTANT CALL]', err.message);
    res.status(500).json({ error: 'Failed to create call room' });
  }
});

module.exports = router;
