/**
 * sessionInvites.js
 *
 * Core logic for the invite → accept → queue pipeline.
 * Called by the sessions route; uses getIO() for live pushes.
 */

const db = require('../db');
const { getIO } = require('../socket');

const INVITE_WINDOW_MINUTES = 5;

// ── Create invites for a list of ranked founders ──────────────────
async function createInvites(sessionId, rankedFounders, investorName) {
  const io = getIO();
  const expiresAt = new Date(Date.now() + INVITE_WINDOW_MINUTES * 60 * 1000);

  const invites = [];

  for (const founder of rankedFounders) {
    const { rows } = await db.query(
      `INSERT INTO session_invites
         (session_id, founder_user_id, match_score, rank, expires_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (session_id, founder_user_id) DO NOTHING
       RETURNING *`,
      [sessionId, founder.user_id, founder.match_score, founder.rank, expiresAt]
    );
    if (!rows.length) continue;
    const invite = rows[0];
    invites.push(invite);

    const notifTitle = `${investorName} wants to hear your pitch!`;
    const notifBody  = `You have ${INVITE_WINDOW_MINUTES} minutes to accept. Don't miss your slot.`;

    const { rows: [notif] } = await db.query(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1, 'session_invite', $2, $3, $4)
       RETURNING *`,
      [
        founder.user_id,
        notifTitle,
        notifBody,
        JSON.stringify({
          session_id:    sessionId,
          invite_id:     invite.id,
          investor_name: investorName,
          match_score:   founder.match_score,
          expires_at:    expiresAt.toISOString(),
        }),
      ]
    );

    io.to(`user:${founder.user_id}`).emit('session:invite', {
      invite,
      notification: notif,
      investor_name: investorName,
      expires_at: expiresAt.toISOString(),
    });
  }

  return invites;
}

// ── Process expired pending invites for a session (lazy check) ───
async function processExpiredInvites(sessionId) {
  const { rows: expired } = await db.query(
    `UPDATE session_invites
     SET status = 'expired', responded_at = NOW()
     WHERE session_id = $1
       AND status = 'pending'
       AND expires_at <= NOW()
     RETURNING *`,
    [sessionId]
  );

  for (const inv of expired) {
    const io = getIO();
    io.to(`user:${inv.founder_user_id}`).emit('session:invite_expired', {
      invite_id:  inv.id,
      session_id: inv.session_id,
    });
    await backfillOne(sessionId);
  }

  return expired;
}

// ── Backfill: invite the next un-invited ranked founder ───────────
async function backfillOne(sessionId) {
  const { rows: [session] } = await db.query(
    `SELECT ranked_founder_ids, invite_cursor, meetings_today FROM sessions WHERE id = $1`,
    [sessionId]
  );
  if (!session?.ranked_founder_ids) return null;

  // Rule 1: never exceed meetings_today cap (count completed + accepted)
  const { rows: [{ filled }] } = await db.query(
    `SELECT COUNT(*)::int AS filled FROM session_invites
     WHERE session_id=$1 AND status IN ('accepted','completed')`,
    [sessionId]
  );
  if (filled >= session.meetings_today) return null;

  const ranked = session.ranked_founder_ids;
  let cursor = session.invite_cursor || 0;

  while (cursor < ranked.length) {
    const candidate = ranked[cursor];
    cursor++;

    const { rows: existing } = await db.query(
      `SELECT id FROM session_invites WHERE session_id = $1 AND founder_user_id = $2`,
      [sessionId, candidate.user_id]
    );
    if (existing.length) continue;

    const { rows: profile } = await db.query(
      `SELECT suspended_until FROM startup_profiles WHERE user_id = $1`,
      [candidate.user_id]
    );
    if (profile[0]?.suspended_until && new Date(profile[0].suspended_until) > new Date()) {
      continue;
    }

    const { rows: [inv] } = await db.query(
      `SELECT ip.name FROM sessions s
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE s.id = $1`,
      [sessionId]
    );
    const investorName = inv?.name || 'An investor';

    await db.query(
      `UPDATE sessions SET invite_cursor = $1, updated_at = NOW() WHERE id = $2`,
      [cursor, sessionId]
    );

    await createInvites(sessionId, [{
      user_id:     candidate.user_id,
      match_score: candidate.score,
      rank:        candidate.rank,
    }], investorName);

    const { rows: [sessionRow] } = await db.query(
      `SELECT ip.user_id AS investor_user_id FROM sessions s
       JOIN investor_profiles ip ON s.investor_id = ip.id
       WHERE s.id = $1`,
      [sessionId]
    );
    if (sessionRow) {
      getIO().to(`user:${sessionRow.investor_user_id}`).emit('session:backfill', {
        session_id: sessionId,
        new_invite: { founder_user_id: candidate.user_id, rank: candidate.rank },
      });
    }

    return candidate;
  }

  await db.query(
    `UPDATE sessions SET invite_cursor = $1, updated_at = NOW() WHERE id = $2`,
    [cursor, sessionId]
  );

  return null;
}

// ── Auto-start the video room for the next accepted founder ───────
// Called after acceptInvite (position=1) and after each pitch ends.
async function autoStartVideo(sessionId, inviteId, founderUserId) {
  try {
    const { createRoom, createToken, PITCH_DURATION_SECS } = require('./daily');

    // Check no room already active for this session
    const { rows: [activeCall] } = await db.query(
      `SELECT id FROM session_invites
       WHERE session_id=$1 AND video_started_at IS NOT NULL AND video_ended_at IS NULL`,
      [sessionId]
    );
    if (activeCall) return; // already a live call, don't start another

    // Get names
    const { rows: [founderRow] } = await db.query(
      `SELECT sp.name, u.email
       FROM users u LEFT JOIN startup_profiles sp ON sp.user_id=u.id
       WHERE u.id=$1`,
      [founderUserId]
    );
    const { rows: [sessionRow] } = await db.query(
      `SELECT ip.name AS investor_name, ip.user_id AS investor_user_id
       FROM sessions s JOIN investor_profiles ip ON s.investor_id=ip.id
       WHERE s.id=$1`,
      [sessionId]
    );
    if (!sessionRow) return;

    const founderName  = founderRow?.name || founderRow?.email || 'Founder';
    const investorName = sessionRow.investor_name || 'Investor';

    const roomName = `st-${inviteId.replace(/-/g, '').slice(0, 16)}-${Date.now().toString(36)}`;
    const room = await createRoom(roomName);

    const founderToken  = await createToken(roomName, founderName, false);
    const investorToken = await createToken(roomName, investorName, true);

    await db.query(
      `UPDATE session_invites
       SET video_room_name=$1, video_room_url=$2, video_started_at=NOW()
       WHERE id=$3`,
      [roomName, room.url, inviteId]
    );

    const io = getIO();

    // Founder: go live immediately
    io.to(`user:${founderUserId}`).emit('pitch:your_turn', {
      invite_id:     inviteId,
      session_id:    sessionId,
      room_url:      room.url,
      token:         founderToken,
      investor_name: investorName,
      duration_secs: PITCH_DURATION_SECS,
    });

    // Investor: auto-open video panel
    io.to(`user:${sessionRow.investor_user_id}`).emit('pitch:start_now', {
      invite_id:    inviteId,
      session_id:   sessionId,
      room_url:     room.url,
      token:        investorToken,
      room_name:    roomName,
      founder_name: founderName,
      duration_secs: PITCH_DURATION_SECS,
    });

    // Push queue refresh to everyone
    io.to(`user:${sessionRow.investor_user_id}`).emit('session:queue_update', {
      session_id: sessionId,
      action:     'video_started',
      invite_id:  inviteId,
    });
  } catch (err) {
    console.error('[AUTO START VIDEO ERROR]', err.message);
  }
}

// ── Accept an invite ──────────────────────────────────────────────
async function acceptInvite(inviteId, founderUserId) {
  const { rows: [invite] } = await db.query(
    `SELECT * FROM session_invites WHERE id = $1 AND founder_user_id = $2`,
    [inviteId, founderUserId]
  );

  if (!invite) throw Object.assign(new Error('Invite not found'), { status: 404 });
  if (invite.status === 'expired' || new Date(invite.expires_at) < new Date()) {
    await db.query(
      `UPDATE session_invites SET status='expired', responded_at=NOW() WHERE id=$1`,
      [inviteId]
    );
    throw Object.assign(new Error('This invite has expired'), { status: 410 });
  }
  if (invite.status !== 'pending') {
    throw Object.assign(new Error(`Invite already ${invite.status}`), { status: 409 });
  }

  // Get next queue position
  const { rows: [{ count }] } = await db.query(
    `SELECT COUNT(*)::int AS count FROM session_invites
     WHERE session_id = $1 AND status = 'accepted'`,
    [invite.session_id]
  );
  const queuePosition = count + 1;

  const { rows: [updated] } = await db.query(
    `UPDATE session_invites
     SET status = 'accepted', responded_at = NOW(), queue_position = $1
     WHERE id = $2
     RETURNING *`,
    [queuePosition, inviteId]
  );

  // Get founder profile for queue display
  const { rows: [founderProfile] } = await db.query(
    `SELECT sp.name, sp.one_line_description, sp.industry, sp.current_phase,
            sp.completeness_score, u.email
     FROM startup_profiles sp
     JOIN users u ON sp.user_id = u.id
     WHERE sp.user_id = $1`,
    [founderUserId]
  );

  // Notify investor of new queue entry
  const { rows: [sessionRow] } = await db.query(
    `SELECT ip.user_id AS investor_user_id FROM sessions s
     JOIN investor_profiles ip ON s.investor_id = ip.id
     WHERE s.id = $1`,
    [invite.session_id]
  );
  if (sessionRow) {
    getIO().to(`user:${sessionRow.investor_user_id}`).emit('session:queue_update', {
      session_id:     invite.session_id,
      invite:         updated,
      founder:        founderProfile,
      queue_position: queuePosition,
      action:         'accepted',
    });
  }

  // Also push a queue refresh to all accepted founders so their waiting page updates
  const { rows: waitingFounders } = await db.query(
    `SELECT founder_user_id FROM session_invites
     WHERE session_id=$1 AND status='accepted' AND id!=$2`,
    [invite.session_id, inviteId]
  );
  const io = getIO();
  waitingFounders.forEach(({ founder_user_id }) => {
    io.to(`user:${founder_user_id}`).emit('session:queue_update', {
      session_id: invite.session_id,
      action:     'accepted',
    });
  });

  // Auto-start video if this is position 1 (no-one ahead in queue)
  if (queuePosition === 1) {
    // Fire-and-forget — don't block the HTTP response
    setImmediate(() => autoStartVideo(invite.session_id, inviteId, founderUserId));
  }

  return { invite: updated, queue_position: queuePosition };
}

// ── Decline an invite ─────────────────────────────────────────────
async function declineInvite(inviteId, founderUserId) {
  const { rows: [invite] } = await db.query(
    `SELECT * FROM session_invites WHERE id = $1 AND founder_user_id = $2`,
    [inviteId, founderUserId]
  );

  if (!invite) throw Object.assign(new Error('Invite not found'), { status: 404 });
  if (invite.status !== 'pending') {
    throw Object.assign(new Error(`Invite already ${invite.status}`), { status: 409 });
  }

  await db.query(
    `UPDATE session_invites SET status='declined', responded_at=NOW() WHERE id=$1`,
    [inviteId]
  );

  const { rows: [sessionRow] } = await db.query(
    `SELECT ip.user_id AS investor_user_id FROM sessions s
     JOIN investor_profiles ip ON s.investor_id = ip.id
     WHERE s.id = $1`,
    [invite.session_id]
  );
  if (sessionRow) {
    getIO().to(`user:${sessionRow.investor_user_id}`).emit('session:queue_update', {
      session_id: invite.session_id,
      invite_id:  inviteId,
      action:     'declined',
    });
  }

  await backfillOne(invite.session_id);

  return { ok: true };
}

// ── Get live queue for investor ───────────────────────────────────
async function getLiveQueue(sessionId) {
  await processExpiredInvites(sessionId);

  const { rows } = await db.query(
    `SELECT
       si.id AS invite_id,
       si.rank,
       si.match_score,
       si.status,
       si.queue_position,
       si.invited_at,
       si.expires_at,
       si.responded_at,
       si.video_started_at,
       si.video_ended_at,
       si.investor_decision,
       si.video_room_name,
       si.video_room_url,
       sp.name,
       sp.one_line_description,
       sp.industry,
       sp.current_phase,
       sp.funding_goal,
       sp.completeness_score,
       sp.pitch_video_url,
       sp.reputation_points,
       u.id    AS founder_user_id
     FROM session_invites si
     JOIN users u ON si.founder_user_id = u.id
     LEFT JOIN startup_profiles sp ON sp.user_id = u.id
     WHERE si.session_id = $1
     ORDER BY
       CASE si.status
         WHEN 'accepted'  THEN 1
         WHEN 'pending'   THEN 2
         WHEN 'completed' THEN 3
         WHEN 'expired'   THEN 4
         WHEN 'declined'  THEN 5
         ELSE 6
       END,
       si.queue_position ASC NULLS LAST,
       si.rank ASC`,
    [sessionId]
  );

  const accepted = rows.filter((r) => r.status === 'accepted');
  const pending  = rows.filter((r) => r.status === 'pending');

  return { queue: rows, accepted_count: accepted.length, pending_count: pending.length };
}

// ── Get queue visible to a waiting founder ───────────────────────
async function getFounderView(sessionId, viewerUserId) {
  const { rows } = await db.query(
    `SELECT
       si.id            AS invite_id,
       si.queue_position,
       si.status,
       si.video_started_at,
       si.video_ended_at,
       si.investor_decision,
       si.founder_user_id,
       sp.name,
       u.email          AS founder_email
     FROM session_invites si
     JOIN users u ON si.founder_user_id = u.id
     LEFT JOIN startup_profiles sp ON sp.user_id = u.id
     WHERE si.session_id = $1
       AND si.status IN ('accepted','completed')
     ORDER BY si.queue_position ASC NULLS LAST`,
    [sessionId]
  );

  // The one currently in meeting = accepted AND video_started_at set AND no video_ended_at
  const inMeeting = rows.find(
    (r) => r.status === 'accepted' && r.video_started_at && !r.video_ended_at
  );

  // Waiting = accepted, no video started yet
  const waiting = rows.filter(
    (r) => r.status === 'accepted' && !r.video_started_at
  );

  const myRow = rows.find((r) => r.founder_user_id === viewerUserId)
    || waiting.find((r) => r.founder_user_id === viewerUserId);

  return {
    in_meeting: inMeeting
      ? {
          name:       inMeeting.name || inMeeting.founder_email,
          started_at: inMeeting.video_started_at,
          is_you:     inMeeting.founder_user_id === viewerUserId,
        }
      : null,
    waiting: waiting.map((r, i) => ({
      position:  r.queue_position || i + 1,
      name:      r.name || r.founder_email,
      is_you:    r.founder_user_id === viewerUserId,
      invite_id: r.invite_id,
    })),
    my_position: myRow?.queue_position || null,
    total_accepted: rows.filter((r) => r.status === 'accepted').length,
  };
}

module.exports = {
  createInvites,
  acceptInvite,
  declineInvite,
  getLiveQueue,
  getFounderView,
  processExpiredInvites,
  backfillOne,
  autoStartVideo,
  INVITE_WINDOW_MINUTES,
};
