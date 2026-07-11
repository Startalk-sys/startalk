'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import VideoRoom from '@/components/VideoRoom';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Video, Users, Briefcase, DollarSign, ArrowLeft,
  CheckCircle, Clock, X, RefreshCw, Star, ChevronDown,
  PhoneCall, Flag,
} from 'lucide-react';

const REPORT_CATEGORIES = [
  { value: 'phase_mismatch',         label: 'Phase mismatch — stated phase doesn\'t match reality' },
  { value: 'funding_ask_mismatch',   label: 'Funding ask mismatch — ask was misrepresented' },
  { value: 'misleading_description', label: 'Misleading description — pitch didn\'t match profile' },
  { value: 'other',                  label: 'Other' },
];

function ReportModal({ founder, sessionId, onClose }) {
  const [category, setCategory] = useState('');
  const [note, setNote]         = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category) { toast.error('Please select a category'); return; }
    setSubmitting(true);
    try {
      await api.post(`/startups/${founder.founder_user_id}/report`, {
        category,
        note: note.trim() || undefined,
        session_id: sessionId,
      });
      toast.success('Report submitted. Our team will review it.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4" style={{ color: '#dc2626' }} />
            <h2 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Report {founder.name || 'this founder'}
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
          Reports are confidential and reviewed by our team. Only submit if you genuinely believe the profile is inaccurate.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              What's the issue? *
            </label>
            <div className="space-y-2">
              {REPORT_CATEGORIES.map(({ value, label }) => (
                <label key={value} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    value={value}
                    checked={category === value}
                    onChange={() => setCategory(value)}
                    className="flex-shrink-0"
                  />
                  <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Additional notes <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea
              className="input resize-none w-full"
              style={{ height: '80px' }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              placeholder="Briefly describe what was misrepresented…"
            />
            <p className="text-[10px] text-right mt-0.5" style={{ color: 'var(--text-muted)' }}>{note.length}/300</p>
          </div>
          <button
            type="submit"
            disabled={!category || submitting}
            className="btn-primary w-full py-2.5 rounded-lg text-sm flex items-center justify-center gap-2"
            style={{ backgroundColor: '#dc2626' }}
          >
            <Flag className="w-3.5 h-3.5" />
            {submitting ? 'Submitting…' : 'Submit Report'}
          </button>
        </form>
      </div>
    </div>
  );
}

const STATUS_LABEL = {
  accepted:  { label: 'In Queue',  color: '#16a34a', bg: '#dcfce7' },
  pending:   { label: 'Invited',   color: '#a16207', bg: '#fef9c3' },
  declined:  { label: 'Declined',  color: '#6b7280', bg: 'var(--surface)' },
  expired:   { label: 'Expired',   color: '#6b7280', bg: 'var(--surface)' },
  completed: { label: 'Pitched',   color: 'var(--primary)', bg: 'var(--primary-100)' },
  stopped:   { label: 'Stopped',   color: '#6b7280', bg: 'var(--surface)' },
};

function CountdownBadge({ expiresAt }) {
  const [secs, setSecs] = useState(() =>
    Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );
  useEffect(() => {
    if (secs <= 0) return;
    const t = setInterval(() => setSecs(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  if (secs <= 0) return <span className="text-xs" style={{ color: '#6b7280' }}>Expired</span>;
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return (
    <span className="text-xs tabular-nums" style={{ color: secs <= 60 ? '#EF4444' : '#a16207', fontFamily: "'Space Grotesk',sans-serif" }}>
      {mm}:{ss}
    </span>
  );
}

export default function SessionQueuePage() {
  const { sessionId } = useParams();
  const { user, loading } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();

  const [data, setData]             = useState(null);
  const [fetching, setFetching]     = useState(true);
  const [activeCall, setActiveCall] = useState(null);
  const [callLoading, setCallLoading] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user?.role !== 'investor') router.push('/dashboard');
  }, [user, loading, router]);

  const fetchQueue = useCallback(async () => {
    try {
      const { data: res } = await api.get(`/sessions/${sessionId}/live-queue`);
      setData(res);

      // Auto-restore active call if a pitch is already in progress
      const live = (res.queue || []).find(f => f.video_started_at && !f.video_ended_at);
      if (live) {
        setActiveCall(prev => {
          if (prev) return prev;
          // Trigger async token refresh — can't await inside setActiveCall
          return { invite_id: live.invite_id, room_url: null, token: null, room_name: live.video_room_name, founder_name: live.name, _needsToken: true };
        });
      }
    } catch {
      toast.error('Failed to load session queue');
    } finally {
      setFetching(false);
    }
  }, [sessionId]);

  useEffect(() => { if (user) fetchQueue(); }, [user, fetchQueue]);

  // Fetch fresh token when restoring an in-progress call
  useEffect(() => {
    if (!activeCall?._needsToken) return;
    api.post('/video/room', { session_id: sessionId, invite_id: activeCall.invite_id })
      .then(({ data: room }) => {
        setActiveCall({
          invite_id:    activeCall.invite_id,
          room_url:     room.room_url,
          token:        room.token,
          room_name:    room.room_name,
          founder_name: activeCall.founder_name,
        });
      })
      .catch(() => toast.error('Could not rejoin video room'));
  }, [activeCall, sessionId]);

  useEffect(() => {
    if (!socket) return;

    const onQueueUpdate = (payload) => {
      if (payload.session_id !== sessionId) return;
      fetchQueue();
      if (payload.action === 'accepted')
        toast.success('A founder joined your queue!');
      else if (payload.action === 'declined')
        toast('A founder declined — backfilling…', { icon: '🔄' });
    };

    const onBackfill = (payload) => {
      if (payload.session_id !== sessionId) return;
      toast('Next ranked founder invited.', { icon: '📨' });
      fetchQueue();
    };

    // ── Auto-open video when server fires pitch:start_now ──────────
    const onStartNow = (payload) => {
      if (payload.session_id !== sessionId) return;
      setActiveCall({
        invite_id:    payload.invite_id,
        room_url:     payload.room_url,
        token:        payload.token,
        room_name:    payload.room_name,
        founder_name: payload.founder_name,
      });
      fetchQueue();
    };

    socket.on('session:queue_update', onQueueUpdate);
    socket.on('session:backfill',     onBackfill);
    socket.on('pitch:start_now',      onStartNow);
    return () => {
      socket.off('session:queue_update', onQueueUpdate);
      socket.off('session:backfill',     onBackfill);
      socket.off('pitch:start_now',      onStartNow);
    };
  }, [socket, sessionId, fetchQueue]);

  // Manual start (fallback if socket missed)
  const startPitch = async (founder) => {
    setCallLoading(founder.invite_id);
    try {
      const { data: room } = await api.post('/video/room', {
        session_id: sessionId,
        invite_id:  founder.invite_id,
      });
      setActiveCall({
        invite_id:    founder.invite_id,
        room_url:     room.room_url,
        token:        room.token,
        room_name:    room.room_name,
        founder_name: room.founder_name || founder.name,
      });
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to start video session');
    } finally {
      setCallLoading(null);
    }
  };

  const endPitch = async (decision) => {
    if (!activeCall) return;
    try {
      await api.patch(`/video/${activeCall.room_name}/end`, {
        invite_id: activeCall.invite_id,
        decision,
      });
      setActiveCall(null);
      fetchQueue();
      if (decision === 'invite')    toast.success('Founder invited to connect!');
      else if (decision === 'pass') toast('Passed — next founder loading…', { icon: '➡️' });
      else if (decision === 'stop_all') {
        toast('Session ended for today.');
        router.push('/dashboard');
      }
    } catch {
      toast.error('Failed to end pitch');
    }
  };

  const cancelSession = async () => {
    try {
      await api.patch(`/sessions/${sessionId}/cancel`);
      toast.success('Session ended.');
      router.push('/dashboard');
    } catch {
      toast.error('Failed to end session');
    }
  };

  if (loading || !user) return null;

  const session  = data?.session;
  const queue    = data?.queue || [];
  const accepted = queue.filter(f => f.status === 'accepted');
  const pending  = queue.filter(f => f.status === 'pending');
  const inMeeting = queue.find(f => f.status === 'accepted' && f.video_started_at && !f.video_ended_at);
  const waitingInQueue = accepted.filter(f => !f.video_started_at);
  const remaining = session ? session.meetings_today - (session.meetings_completed || 0) : 0;

  return (
    <div className="page-shell">
      <Navbar />
      {reportTarget && (
        <ReportModal
          founder={reportTarget}
          sessionId={sessionId}
          onClose={() => setReportTarget(null)}
        />
      )}
      <main className="max-w-feed mx-auto px-4 py-6">

        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-1.5 text-sm mb-5 btn-ghost px-2 py-1 rounded-lg"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </button>

        {fetching ? (
          <div className="space-y-4">
            <div className="skeleton h-24 rounded-xl" />
            {[1,2,3].map(i => <div key={i} className="skeleton h-32 rounded-xl" />)}
          </div>
        ) : !session ? (
          <div className="text-center py-20">
            <p style={{ color: 'var(--text-muted)' }}>Session not found.</p>
          </div>
        ) : (
          <>
            {/* ── Active video call ─────────────────────────────── */}
            {activeCall && activeCall.room_url && activeCall.token && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                      Live — {activeCall.founder_name}
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveCall(null)}
                    className="text-xs px-3 py-1.5 rounded-lg"
                    style={{ background: 'var(--surface)', color: 'var(--text-muted)' }}
                  >
                    <ChevronDown className="w-3.5 h-3.5 inline mr-1" />Minimise
                  </button>
                </div>
                <VideoRoom
                  roomUrl={activeCall.room_url}
                  token={activeCall.token}
                  role="investor"
                  founderName={activeCall.founder_name}
                  onEnd={endPitch}
                />
              </div>
            )}

            {/* ── Session stats bar ─────────────────────────────── */}
            <div className="card mb-5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--primary-100)' }}>
                  <Video className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                </div>
                <div>
                  <h1 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                    Live Session
                  </h1>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Started {new Date(session.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex gap-4 text-center">
                  {[
                    { val: inMeeting ? 1 : 0, label: 'In Call', color: '#EF4444' },
                    { val: waitingInQueue.length, label: 'Waiting', color: '#16a34a' },
                    { val: pending.length, label: 'Invited', color: '#a16207' },
                    { val: remaining, label: 'Remaining', color: 'var(--text-secondary)' },
                  ].map(({ val, label, color }) => (
                    <div key={label}>
                      <p className="text-2xl font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color }}>{val}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={fetchQueue} className="btn-ghost p-2 rounded-lg" title="Refresh">
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={cancelSession}
                    className="flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-lg"
                    style={{ color: '#EF4444', border: '1px solid #EF4444' }}
                  >
                    <X className="w-3.5 h-3.5" /> End Session
                  </button>
                </div>
              </div>
            </div>

            {/* ── Queue ─────────────────────────────────────────── */}
            {queue.length === 0 ? (
              <div className="card text-center py-16">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-30" style={{ color: 'var(--text-muted)' }} />
                <p className="font-semibold text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Waiting for founders to respond…
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Invites sent. Founders have 5 minutes to accept.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)', fontFamily: "'Space Grotesk',sans-serif" }}>
                  {accepted.length} confirmed · {pending.length} invited · {queue.filter(f => f.status === 'completed').length} completed
                </p>

                {queue.map(founder => {
                  const si       = STATUS_LABEL[founder.status] || STATUS_LABEL.pending;
                  const faded    = ['declined','expired','stopped'].includes(founder.status);
                  const isLive   = founder.video_started_at && !founder.video_ended_at;
                  const isCurrent = activeCall?.invite_id === founder.invite_id;

                  return (
                    <div
                      key={founder.invite_id}
                      className="card flex flex-col sm:flex-row gap-4"
                      style={{
                        opacity: faded ? 0.45 : 1,
                        transition: 'opacity 0.3s',
                        border: isLive ? '2px solid #EF4444' : isCurrent ? '2px solid var(--primary)' : undefined,
                      }}
                    >
                      {/* Position badge */}
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                        style={{
                          backgroundColor: isLive ? '#EF4444' : founder.status === 'accepted' ? 'var(--primary)' : 'var(--surface)',
                          color: (isLive || founder.status === 'accepted') ? '#fff' : 'var(--text-muted)',
                          fontFamily: "'Space Grotesk',sans-serif",
                        }}
                      >
                        {isLive ? <PhoneCall className="w-4 h-4" /> : founder.queue_position || founder.rank}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap mb-1.5">
                          <div>
                            <h3 className="font-bold text-sm" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                              {founder.name || founder.founder_email}
                              {isLive && <span className="ml-2 text-xs font-normal" style={{ color: '#EF4444' }}>● In call now</span>}
                            </h3>
                            {founder.one_line_description && (
                              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{founder.one_line_description}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
                            <span className="badge" style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
                              <Star className="w-3 h-3 mr-1" />{Math.round(founder.match_score)}/100
                            </span>
                            <span className="badge" style={{ backgroundColor: si.bg, color: si.color }}>{si.label}</span>
                            {founder.status === 'pending' && (
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
                                <CountdownBadge expiresAt={founder.expires_at} />
                              </div>
                            )}
                            {founder.status === 'accepted' && founder.queue_position && !isLive && (
                              <span className="text-xs font-bold" style={{ color: '#16a34a' }}>
                                #{founder.queue_position} in queue
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 mb-2">
                          {founder.industry && (
                            <span className="badge badge-secondary flex items-center gap-1">
                              <Briefcase className="w-3 h-3" />{founder.industry}
                            </span>
                          )}
                          {founder.current_phase && (
                            <span className="badge" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}>
                              {founder.current_phase}
                            </span>
                          )}
                          {founder.funding_goal && (
                            <span className="badge badge-primary flex items-center gap-1">
                              <DollarSign className="w-3 h-3" />${Number(founder.funding_goal).toLocaleString()}
                            </span>
                          )}
                        </div>

                        {/* Manual start — shown only if no active call and this founder is ready */}
                        {founder.status === 'accepted' && !isLive && !activeCall && (
                          <button
                            className="btn-primary text-xs py-1.5 px-4 rounded-lg flex items-center gap-1.5"
                            onClick={() => startPitch(founder)}
                            disabled={callLoading === founder.invite_id}
                          >
                            {callLoading === founder.invite_id ? (
                              <><div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />Starting…</>
                            ) : (
                              <><Video className="w-3.5 h-3.5" />Start 120s Pitch</>
                            )}
                          </button>
                        )}

                        {founder.status === 'completed' && (
                          <div className="flex items-center gap-3 flex-wrap mt-1">
                            {founder.investor_decision && (
                              <span className="text-xs font-semibold" style={{ color: founder.investor_decision === 'invite' ? '#16a34a' : 'var(--text-muted)' }}>
                                Decision: {founder.investor_decision === 'invite' ? '✓ Invited to connect' : 'Passed'}
                              </span>
                            )}
                            <button
                              onClick={() => setReportTarget(founder)}
                              className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg transition-all"
                              style={{ color: '#dc2626', backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}
                            >
                              <Flag className="w-3 h-3" /> Report
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
