'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Minimize2, Maximize2, Users } from 'lucide-react';
import api from '@/lib/api';

// Incoming call toast — shown when someone calls you
export function IncomingCallToast({ call, onAccept, onDecline }) {
  return (
    <div className="fixed bottom-24 right-4 z-[200] w-72 rounded-2xl p-4 shadow-modal"
      style={{ backgroundColor: 'var(--card)', border: '2px solid var(--primary)' }}>
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 animate-pulse"
          style={{ backgroundColor: 'var(--primary-100)' }}>
          <span className="text-lg">{call.caller_name?.[0]?.toUpperCase() || '?'}</span>
        </div>
        <div>
          <p className="text-sm font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
            {call.caller_name}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Incoming audio call…</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={() => onDecline(call.call_id)}
          className="flex-1 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5"
          style={{ backgroundColor: '#fef2f2', color: '#dc2626' }}>
          <PhoneOff className="w-4 h-4" /> Decline
        </button>
        <button onClick={() => onAccept(call.call_id)}
          className="flex-1 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5"
          style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}>
          <Mic className="w-4 h-4" /> Accept
        </button>
      </div>
    </div>
  );
}

// Main inline call overlay
export default function InlineCall({ callData, onEnd }) {
  const containerRef = useRef(null);
  const frameRef     = useRef(null);
  const [status, setStatus]     = useState('connecting');
  const [muted, setMuted]       = useState(false);
  const [videoOn, setVideoOn]   = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [duration, setDuration] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || !callData?.room_url) return;
    let cancelled = false;

    const init = async () => {
      const DailyIframe = (await import('@daily-co/daily-js')).default;
      if (cancelled) return;

      const existing = DailyIframe.getCallInstance();
      if (existing) await existing.destroy();

      const frame = DailyIframe.createFrame(containerRef.current, {
        showLeaveButton: false,
        showFullscreenButton: false,
        iframeStyle: { width:'100%', height:'100%', border:'none', borderRadius:'8px' },
      });
      frameRef.current = frame;

      frame.on('joined-meeting', () => {
        setStatus('active');
        timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
      });
      frame.on('left-meeting', () => {
        setStatus('ended');
        clearInterval(timerRef.current);
        onEnd?.();
      });
      frame.on('error', () => setStatus('error'));

      const joinOpts = { startVideoOff: true, startAudioOff: false };
      if (callData.token) {
        await frame.join({ url: `${callData.room_url}?t=${callData.token}`, ...joinOpts });
      } else {
        await frame.join({ url: callData.room_url, ...joinOpts });
      }
    };

    init().catch(() => setStatus('error'));
    return () => {
      cancelled = true;
      clearInterval(timerRef.current);
      frameRef.current?.destroy().catch(() => {});
    };
  }, [callData]);

  const toggleMute = useCallback(() => {
    frameRef.current?.setLocalAudio(muted);
    setMuted(m => !m);
  }, [muted]);

  const toggleVideo = useCallback(() => {
    frameRef.current?.setLocalVideo(!videoOn);
    setVideoOn(v => !v);
  }, [videoOn]);

  const hangUp = useCallback(async () => {
    if (callData?.call_id) {
      await api.post(`/community/calls/${callData.call_id}/end`).catch(() => {});
    }
    await frameRef.current?.leave().catch(() => {});
    onEnd?.();
  }, [callData, onEnd]);

  const fmt = (s) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-[200] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-modal cursor-pointer"
        style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}
        onClick={() => setMinimized(false)}>
        <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: '#22c55e' }} />
        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {status === 'active' ? fmt(duration) : 'Connecting…'}
        </span>
        <Maximize2 className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        <button onClick={e => { e.stopPropagation(); hangUp(); }}
          className="w-7 h-7 rounded-full flex items-center justify-center"
          style={{ backgroundColor: '#dc2626' }}>
          <PhoneOff className="w-3.5 h-3.5 text-white" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-[200] rounded-2xl shadow-modal overflow-hidden"
      style={{
        width: videoOn ? 360 : 300,
        backgroundColor: 'var(--card)',
        border: '1px solid var(--border)',
      }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5"
        style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2">
          {status === 'active'
            ? <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22c55e' }} />
            : <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#f59e0b' }} />
          }
          <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            {status === 'connecting' ? 'Connecting…'
           : status === 'active'    ? fmt(duration)
           : status === 'error'     ? 'Call failed'
           : 'Call ended'}
          </span>
        </div>
        <button onClick={() => setMinimized(true)}>
          <Minimize2 className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>

      {/* Video frame — hidden when audio-only */}
      <div ref={containerRef}
        style={{
          height: videoOn ? 200 : 0,
          overflow: 'hidden',
          transition: 'height 0.3s ease',
          backgroundColor: '#000',
        }}
      />

      {/* Audio-only avatar */}
      {!videoOn && (
        <div className="flex flex-col items-center justify-center py-6 gap-2">
          <div className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold"
            style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily:"'Space Grotesk',sans-serif" }}>
            {callData?.caller_name?.[0]?.toUpperCase() || callData?.other_name?.[0]?.toUpperCase() || '?'}
          </div>
          {status === 'active' && (
            <div className="flex gap-1 items-end h-4">
              {[1,2,3,4,3,2,1].map((h,i) => (
                <div key={i} className="w-1 rounded-full animate-pulse"
                  style={{ height: h*4, backgroundColor: 'var(--primary)',
                    animationDelay: `${i*100}ms` }} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 px-4 py-3"
        style={{ borderTop: '1px solid var(--border)' }}>
        <button onClick={toggleMute}
          className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
          style={{ backgroundColor: muted ? '#fef2f2' : 'var(--surface)' }}>
          {muted
            ? <MicOff className="w-4 h-4" style={{ color: '#dc2626' }} />
            : <Mic className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />}
        </button>
        <button onClick={toggleVideo}
          className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
          style={{ backgroundColor: videoOn ? 'var(--primary-100)' : 'var(--surface)' }}>
          {videoOn
            ? <Video className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            : <VideoOff className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
        </button>
        <button onClick={hangUp}
          className="w-12 h-10 rounded-full flex items-center justify-center"
          style={{ backgroundColor: '#dc2626' }}>
          <PhoneOff className="w-4 h-4 text-white" />
        </button>
      </div>
    </div>
  );
}
