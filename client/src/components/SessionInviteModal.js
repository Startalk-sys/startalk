'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Video, Clock, Check, X } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const WINDOW_SECONDS = 5 * 60; // 5 minutes

export default function SessionInviteModal({ invite, onClose }) {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const expires = new Date(invite.expires_at).getTime();
    return Math.max(0, Math.round((expires - Date.now()) / 1000));
  });
  const [responding, setResponding] = useState(false);
  const [done, setDone] = useState(false); // accepted or expired

  // Countdown ticker
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) { clearInterval(t); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const pct = Math.round((secondsLeft / WINDOW_SECONDS) * 100);
  const urgent = secondsLeft <= 60;

  const respond = async (response) => {
    setResponding(true);
    try {
      const { data } = await api.post(
        `/sessions/${invite.data?.session_id}/invites/${invite.data?.invite_id}/respond`,
        { response }
      );
      if (response === 'accepted') {
        toast.success(`You're in the queue at position #${data.queue_position}!`);
        setDone(true);
        setTimeout(() => {
          onClose();
          const iid = invite.data?.invite_id || invite.invite_id;
          const sid = invite.data?.session_id;
          router.push(`/pitch/${iid}?s=${sid}`);
        }, 1500);
      } else {
        toast('Invite declined.', { icon: '👋' });
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to respond');
      if (err.response?.status === 410) onClose(); // expired
    } finally {
      setResponding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)' }}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden shadow-modal"
        style={{ backgroundColor: 'var(--card)' }}
      >
        {/* Countdown bar */}
        <div className="h-1.5 w-full" style={{ backgroundColor: 'var(--border)' }}>
          <div
            className="h-1.5 transition-all duration-1000"
            style={{
              width: `${pct}%`,
              backgroundColor: urgent ? '#EF4444' : 'var(--primary)',
            }}
          />
        </div>

        <div className="p-6">
          {/* Icon + heading */}
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Video className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2
                className="text-lg font-bold"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
              >
                Pitch session invite!
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {invite.investor_name || 'An investor'} wants to hear your pitch
              </p>
            </div>
          </div>

          {/* Match score */}
          {invite.data?.match_score && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg mb-4"
              style={{ backgroundColor: 'var(--primary-50)' }}
            >
              <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Match score</span>
              <span
                className="text-sm font-bold"
                style={{ color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {invite.data.match_score}/100
              </span>
            </div>
          )}

          {done ? (
            <div className="text-center py-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3"
                style={{ backgroundColor: '#dcfce7' }}
              >
                <Check className="w-7 h-7" style={{ color: '#16a34a' }} />
              </div>
              <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                You're in the queue!
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Taking you to the session page…
              </p>
            </div>
          ) : secondsLeft === 0 ? (
            <div className="text-center py-4">
              <p className="font-bold text-sm" style={{ color: '#EF4444' }}>Invite expired</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                This slot went to another founder.
              </p>
              <button onClick={onClose} className="btn-ghost text-xs mt-3 px-4 py-1.5 rounded-lg">
                Close
              </button>
            </div>
          ) : (
            <>
              {/* Countdown */}
              <div className="flex items-center justify-center gap-2 mb-5">
                <Clock className="w-4 h-4" style={{ color: urgent ? '#EF4444' : 'var(--text-muted)' }} />
                <span
                  className="text-2xl font-bold tabular-nums"
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    color: urgent ? '#EF4444' : 'var(--text-primary)',
                  }}
                >
                  {mm}:{ss}
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>remaining</span>
              </div>

              {/* Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => respond('declined')}
                  disabled={responding}
                  className="btn-secondary py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
                >
                  <X className="w-4 h-4" /> Decline
                </button>
                <button
                  onClick={() => respond('accepted')}
                  disabled={responding}
                  className="btn-primary py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
                >
                  <Check className="w-4 h-4" />
                  {responding ? 'Joining…' : 'Accept'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
