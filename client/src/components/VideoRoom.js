'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Video, Mic, MicOff, VideoOff, PhoneOff, Clock } from 'lucide-react';

const PITCH_DURATION = 120; // seconds

export default function VideoRoom({
  roomUrl,
  token,
  onEnd,            // called with decision: 'invite' | 'pass' | 'stop_all'
  role,             // 'investor' | 'founder'
  founderName,
  investorName,
}) {
  const containerRef = useRef(null);
  const callRef      = useRef(null);
  const timerRef     = useRef(null);

  const [callState, setCallState]   = useState('loading'); // loading | joined | left
  const [audioOn, setAudioOn]       = useState(true);
  const [videoOn, setVideoOn]       = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(PITCH_DURATION);
  const [timerStarted, setTimerStarted] = useState(false);
  const [error, setError]           = useState(null);

  // Start countdown when both participants have joined
  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    setTimerStarted(true);
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          // Auto-end when timer hits 0 (investor side only — prevents double-call)
          if (role === 'investor') {
            onEnd?.('pass'); // default to pass on timeout
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }, [role, onEnd]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const DailyIframe = (await import('@daily-co/daily-js')).default;

        // Destroy any leftover instance (handles React Strict Mode double-invoke)
        try {
          const existing = DailyIframe.getCallInstance();
          if (existing) await existing.destroy();
        } catch {}

        // If cleanup already ran while we were awaiting, bail out
        if (cancelled) return;

        const call = DailyIframe.createFrame(containerRef.current, {
          iframeStyle: {
            position: 'absolute',
            top: 0, left: 0,
            width: '100%', height: '100%',
            border: 'none',
            borderRadius: '12px',
          },
          showLeaveButton:      false,
          showFullscreenButton: false,
        });

        callRef.current = call;

        call.on('joined-meeting',    () => { if (!cancelled) setCallState('joined'); });
        call.on('left-meeting',      () => { if (!cancelled) setCallState('left'); });
        call.on('error',             (e) => { if (!cancelled) setError(e.errorMsg || 'Call error'); });
        call.on('participant-joined', (evt) => {
          if (!cancelled && !evt.participant.local) startTimer();
        });

        await call.join({ url: roomUrl, token });
      } catch (e) {
        if (!cancelled) setError(e.message || 'Failed to start video');
      }
    })();

    return () => {
      cancelled = true;
      clearInterval(timerRef.current);
      if (callRef.current) {
        callRef.current.destroy();
        callRef.current = null;
      }
    };
  }, [roomUrl, token, startTimer]);

  const toggleAudio = async () => {
    await callRef.current?.setLocalAudio(!audioOn);
    setAudioOn((v) => !v);
  };

  const toggleVideo = async () => {
    await callRef.current?.setLocalVideo(!videoOn);
    setVideoOn((v) => !v);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const isUrgent = secondsLeft <= 30;

  if (error) {
    return (
      <div className="card flex flex-col items-center justify-center py-16 text-center">
        <Video className="w-10 h-10 mb-3 opacity-40" style={{ color: 'var(--text-muted)' }} />
        <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Video error</p>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>{error}</p>
        {roomUrl && (
          <a
            href={roomUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-primary px-5 py-2.5 rounded-lg text-sm flex items-center gap-2"
          >
            <Video className="w-4 h-4" /> Open in Daily.co
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Video container */}
      <div
        className="relative w-full rounded-xl overflow-hidden"
        style={{ paddingBottom: '56.25%', background: '#0f0f0f' }}
      >
        <div ref={containerRef} className="absolute inset-0" />

        {callState === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center" style={{ background: '#0f0f0f' }}>
            <div className="text-center">
              <div className="w-10 h-10 border-2 border-primary rounded-full border-t-transparent animate-spin mx-auto mb-3" style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }} />
              <p className="text-sm text-white opacity-70">Connecting…</p>
            </div>
          </div>
        )}

        {/* Timer overlay */}
        {callState === 'joined' && (
          <div
            className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-sm font-bold tabular-nums"
            style={{
              background: isUrgent ? '#EF4444' : 'rgba(0,0,0,0.6)',
              color: '#fff',
              fontFamily: "'Space Grotesk', sans-serif",
              backdropFilter: 'blur(8px)',
            }}
          >
            <Clock className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
            {timerStarted ? `${mm}:${ss}` : 'Waiting for other party…'}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="card flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-4">

        {/* Mute / cam toggles */}
        <div className="flex gap-3">
          <button
            onClick={toggleAudio}
            className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
            style={{ background: audioOn ? 'var(--surface)' : '#EF4444' }}
            title={audioOn ? 'Mute' : 'Unmute'}
          >
            {audioOn
              ? <Mic className="w-4 h-4" style={{ color: 'var(--text-primary)' }} />
              : <MicOff className="w-4 h-4 text-white" />
            }
          </button>
          <button
            onClick={toggleVideo}
            className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
            style={{ background: videoOn ? 'var(--surface)' : '#EF4444' }}
            title={videoOn ? 'Turn off camera' : 'Turn on camera'}
          >
            {videoOn
              ? <Video className="w-4 h-4" style={{ color: 'var(--text-primary)' }} />
              : <VideoOff className="w-4 h-4 text-white" />
            }
          </button>
        </div>

        {/* Participant label */}
        <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          {role === 'investor'
            ? `Pitching with: ${founderName || 'Founder'}`
            : `Pitching to: ${investorName || 'Investor'}`
          }
        </p>

        {/* Investor decision buttons */}
        {role === 'investor' && (
          <div className="flex gap-2">
            <button
              onClick={() => onEnd?.('pass')}
              className="text-sm font-semibold px-4 py-2 rounded-lg border transition-colors"
              style={{ color: '#EF4444', borderColor: '#EF4444' }}
            >
              Pass
            </button>
            <button
              onClick={() => onEnd?.('invite')}
              className="btn-primary text-sm px-4 py-2 rounded-lg"
            >
              Invite
            </button>
            <button
              onClick={() => onEnd?.('stop_all')}
              className="text-xs font-semibold px-3 py-2 rounded-lg"
              style={{ background: 'var(--surface)', color: 'var(--text-muted)' }}
              title="End all sessions for today"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Founder — read-only, just wait */}
        {role === 'founder' && (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Give your best 120-second pitch!
          </p>
        )}
      </div>
    </div>
  );
}
