'use client';
import { useEffect, useRef, useState } from 'react';
import { Video, PhoneOff, Clock } from 'lucide-react';

const PITCH_DURATION = 120;

export default function VideoRoom({
  roomUrl,
  token,
  onEnd,
  role,
  founderName,
  investorName,
}) {
  const timerRef                      = useRef(null);
  const [secondsLeft, setSecondsLeft] = useState(PITCH_DURATION);
  const [started, setStarted]         = useState(false);

  // Start the 120-second timer as soon as the component mounts
  useEffect(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          if (role === 'investor') onEnd?.('pass');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    setStarted(true);
    return () => {
      clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [role, onEnd]);

  if (!roomUrl) return null;

  const embedUrl = `${roomUrl}?t=${token}`;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const isUrgent = secondsLeft <= 30;

  return (
    <div className="flex flex-col gap-4">
      {/* Video iframe */}
      <div
        className="relative w-full rounded-xl overflow-hidden"
        style={{ paddingBottom: '56.25%', background: '#0f0f0f' }}
      >
        <iframe
          src={embedUrl}
          allow="camera; microphone; display-capture; autoplay"
          allowFullScreen
          style={{
            position: 'absolute',
            top: 0, left: 0,
            width: '100%', height: '100%',
            border: 'none',
            borderRadius: '12px',
          }}
        />

        {/* Timer overlay */}
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-sm font-bold tabular-nums pointer-events-none"
          style={{
            background: isUrgent ? '#EF4444' : 'rgba(0,0,0,0.6)',
            color: '#fff',
            fontFamily: "'Space Grotesk', sans-serif",
            backdropFilter: 'blur(8px)',
            zIndex: 10,
          }}
        >
          <Clock className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
          {started ? `${mm}:${ss}` : 'Starting…'}
        </div>
      </div>

      {/* Controls */}
      <div className="card flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-4">
        <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          {role === 'investor'
            ? `Pitching with: ${founderName || 'Founder'}`
            : `Pitching to: ${investorName || 'Investor'}`}
        </p>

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

        {role === 'founder' && (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Give your best 120-second pitch!
          </p>
        )}
      </div>
    </div>
  );
}
