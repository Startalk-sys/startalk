'use client';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import VideoRoom from '@/components/VideoRoom';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import {
  Clock, CheckCircle, XCircle, Loader, Video,
  Users, PhoneCall, ArrowRight,
} from 'lucide-react';

function PitchPageInner() {
  const { inviteId }  = useParams();
  const searchParams  = useSearchParams();
  const sessionId     = searchParams.get('s');
  const { user, loading } = useAuth();
  const { socket }    = useSocket();
  const router        = useRouter();

  const [phase, setPhase]         = useState('waiting'); // waiting | live | ended
  const [videoData, setVideoData] = useState(null);
  const [endResult, setEndResult] = useState(null);
  const [queueView, setQueueView] = useState(null);      // founder-view data
  const [queueLoading, setQueueLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user?.role !== 'startup') router.push('/dashboard');
  }, [user, loading, router]);

  // ── Fetch queue view ────────────────────────────────────────────
  const fetchQueue = useCallback(async () => {
    if (!sessionId) return;
    try {
      const { data } = await api.get(`/sessions/${sessionId}/founder-view`);
      setQueueView(data);
    } catch { /* non-fatal */ } finally {
      setQueueLoading(false);
    }
  }, [sessionId]);

  useEffect(() => { if (user && sessionId) fetchQueue(); }, [user, sessionId, fetchQueue]);

  // Auto-start video if it's already our turn (missed the socket event)
  useEffect(() => {
    if (phase !== 'waiting') return;
    if (!queueView?.in_meeting?.is_you) return;
    if (!sessionId) return;
    api.get(`/sessions/${sessionId}/invites/${inviteId}/room`)
      .then(({ data }) => {
        setVideoData({ room_url: data.room_url, token: data.token, investor_name: data.investor_name });
        setPhase('live');
      })
      .catch(() => {}); // not ready yet, socket will fire when ready
  }, [queueView, phase, sessionId, inviteId]);

  // ── Socket listeners ────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const onYourTurn = (payload) => {
      if (payload.invite_id !== inviteId) return;
      setVideoData({
        room_url:      payload.room_url,
        token:         payload.token,
        investor_name: payload.investor_name,
        duration_secs: payload.duration_secs,
      });
      setPhase('live');
    };

    const onEnded = (payload) => {
      if (payload.invite_id !== inviteId) return;
      setPhase('ended');
      setEndResult({ decision: payload.decision, message: payload.message });
    };

    const onStopped = () => {
      setPhase('ended');
      setEndResult({ decision: 'stopped', message: 'The investor has ended the session for today.' });
    };

    // Refresh queue when anyone accepts or pitch status changes
    const onQueueUpdate = (payload) => {
      if (payload.session_id !== sessionId) return;
      fetchQueue();
    };

    socket.on('pitch:your_turn',       onYourTurn);
    socket.on('pitch:ended',           onEnded);
    socket.on('pitch:session_stopped', onStopped);
    socket.on('session:queue_update',  onQueueUpdate);

    return () => {
      socket.off('pitch:your_turn',       onYourTurn);
      socket.off('pitch:ended',           onEnded);
      socket.off('pitch:session_stopped', onStopped);
      socket.off('session:queue_update',  onQueueUpdate);
    };
  }, [socket, inviteId, sessionId, fetchQueue]);

  if (loading || !user) return null;

  const inMeeting    = queueView?.in_meeting;
  const waiting      = queueView?.waiting || [];
  const myPosition   = queueView?.my_position;
  const totalAccepted = queueView?.total_accepted || 0;
  const investorName = queueView?.session?.investor_name || 'the investor';

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-feed mx-auto px-4 py-6">

        {/* ── LIVE VIDEO ────────────────────────────────────────── */}
        {phase === 'live' && videoData && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
              Live Pitch — 120 seconds
            </h2>
            <VideoRoom
              roomUrl={videoData.room_url}
              token={videoData.token}
              role="founder"
              investorName={videoData.investor_name}
              onEnd={null}
            />
          </div>
        )}

        {/* ── WAITING ──────────────────────────────────────────── */}
        {phase === 'waiting' && (
          <div className="space-y-4">

            {/* My position card */}
            <div
              className="card flex items-center gap-4 p-5"
              style={{ border: '2px solid var(--primary)' }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-bold flex-shrink-0"
                style={{ backgroundColor: 'var(--primary)', color: '#fff', fontFamily: "'Space Grotesk',sans-serif" }}
              >
                #{myPosition ?? '…'}
              </div>
              <div>
                <p className="font-bold text-base" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                  You are #{myPosition ?? '…'} in the queue
                </p>
                <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Pitching to {investorName} · {totalAccepted} founder{totalAccepted !== 1 ? 's' : ''} accepted
                </p>
                <div className="flex items-center gap-1.5 mt-2">
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'var(--primary)' }} />
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Keep this page open — video starts automatically when it's your turn
                  </span>
                </div>
              </div>
            </div>

            {/* Who is in meeting right now */}
            {queueLoading ? (
              <div className="card p-5 flex items-center gap-3">
                <Loader className="w-5 h-5 animate-spin" style={{ color: 'var(--text-muted)' }} />
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading queue…</span>
              </div>
            ) : (
              <>
                {inMeeting && (
                  <div className="card p-4" style={{ border: '1px solid #EF4444' }}>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: '#EF4444' }}
                      >
                        <PhoneCall className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#EF4444' }}>
                            In Meeting Now
                          </p>
                        </div>
                        <p className="text-sm font-bold mt-0.5" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                          {inMeeting.is_you ? 'You (getting started…)' : inMeeting.name}
                        </p>
                        {inMeeting.started_at && (
                          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            Started at {new Date(inMeeting.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {!inMeeting && (
                  <div className="card p-4 flex items-center gap-3">
                    <Video className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      No pitch in progress yet — waiting to start.
                    </p>
                  </div>
                )}

                {/* Waiting queue list */}
                {waiting.length > 0 && (
                  <div className="card p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Users className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                      <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                        Waiting in queue ({waiting.length})
                      </p>
                    </div>
                    <div className="space-y-2">
                      {waiting.map((founder, i) => (
                        <div
                          key={founder.invite_id || i}
                          className="flex items-center gap-3 py-2 px-3 rounded-lg"
                          style={{
                            backgroundColor: founder.is_you ? 'var(--primary-100)' : 'var(--surface)',
                            border: founder.is_you ? '1px solid var(--primary)' : '1px solid transparent',
                          }}
                        >
                          {/* Position number */}
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                            style={{
                              backgroundColor: founder.is_you ? 'var(--primary)' : 'var(--border)',
                              color: founder.is_you ? '#fff' : 'var(--text-secondary)',
                              fontFamily: "'Space Grotesk',sans-serif",
                            }}
                          >
                            {founder.position}
                          </div>

                          <p className="text-sm font-medium flex-1" style={{ color: 'var(--text-primary)' }}>
                            {founder.is_you ? 'You' : founder.name}
                          </p>

                          {founder.is_you && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--primary)', color: '#fff' }}>
                              You
                            </span>
                          )}

                          {i + 1 < waiting.length && (
                            <ArrowRight className="w-3.5 h-3.5 opacity-30" style={{ color: 'var(--text-muted)' }} />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── ENDED ────────────────────────────────────────────── */}
        {phase === 'ended' && (
          <div className="card text-center py-20 flex flex-col items-center gap-5">
            {endResult?.decision === 'invite' ? (
              <>
                <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: '#dcfce7' }}>
                  <CheckCircle className="w-8 h-8" style={{ color: '#16a34a' }} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: '#16a34a' }}>
                    You got an invite!
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{endResult.message}</p>
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'var(--surface)' }}>
                  <XCircle className="w-8 h-8" style={{ color: 'var(--text-muted)' }} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                    Session ended
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {endResult?.message || 'The pitch session has ended.'}
                  </p>
                </div>
              </>
            )}
            <button
              onClick={() => router.push('/dashboard')}
              className="btn-primary px-6 py-2.5 rounded-lg text-sm font-semibold mt-2"
            >
              Back to Dashboard
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

// useSearchParams requires Suspense boundary in Next.js 14
export default function PitchPage() {
  return (
    <Suspense fallback={null}>
      <PitchPageInner />
    </Suspense>
  );
}
