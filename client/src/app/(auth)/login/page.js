'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Star, Users, Zap } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

function StarTalkLogo() {
  return (
    <img src="/logo.svg" alt="StarTalk" style={{ display: 'block', height: '28px', width: 'auto', filter: 'var(--logo-filter)' }} />
  );
}

/* ── Shark password toggle ───────────────────────────────────────── */
function SharkToggle({ visible, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={visible ? 'Hide password' : 'Show password'}
      style={{
        position: 'absolute', right: '12px', top: '50%',
        transform: 'translateY(-50%)',
        background: 'none', border: 'none', cursor: 'pointer',
        padding: '2px', lineHeight: 0,
        transition: 'transform 0.15s ease',
      }}
      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-50%) scale(1.15)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(-50%) scale(1)'}
    >
      <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
        <path d="M14 10 L16 4 L18 10" fill="#3B6FF5" />
        <ellipse cx="16" cy="18" rx="12" ry="10" fill="#3B6FF5" />
        <ellipse cx="16" cy="21" rx="8" ry="5.5" fill="#6090FF" />
        <path d="M10 24 L12 27 L14 24 L16 27 L18 24 L20 27 L22 24" stroke="white" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {visible ? (
          <>
            <circle cx="12" cy="16" r="2.5" fill="white" />
            <circle cx="20" cy="16" r="2.5" fill="white" />
            <circle cx="12.7" cy="16.5" r="1.2" fill="#0A0A1E" />
            <circle cx="20.7" cy="16.5" r="1.2" fill="#0A0A1E" />
            <circle cx="13.2" cy="15.9" r="0.4" fill="white" />
            <circle cx="21.2" cy="15.9" r="0.4" fill="white" />
          </>
        ) : (
          <>
            <path d="M10 16 Q12 13.5 14 16" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <path d="M18 16 Q20 13.5 22 16" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <text x="24" y="11" fontSize="5" fill="#6090FF" fontWeight="bold">z</text>
            <text x="26" y="8"  fontSize="4" fill="#6090FF" fontWeight="bold">z</text>
          </>
        )}
      </svg>
    </button>
  );
}

/* ── Mobile/tablet stats bar ─────────────────────────────────────── */
function MobileStatBar() {
  return (
    <div
      className="lg:hidden flex items-center justify-center gap-4 py-2.5 px-4 mb-6 rounded-xl text-xs"
      style={{ backgroundColor: 'rgba(59,111,245,0.07)', border: '1px solid rgba(59,111,245,0.12)' }}
    >
      <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
        <span className="w-1.5 h-1.5 rounded-full bg-green-500" style={{ animation: 'pulse 1.5s infinite' }} />
        <span style={{ color: '#22C55E', fontWeight: 600 }}>3 live</span>
      </span>
      <span style={{ color: 'var(--divider)' }}>·</span>
      <span className="flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
        <Zap className="w-3 h-3" style={{ color: 'var(--primary)' }} />
        12 sessions today
      </span>
      <span style={{ color: 'var(--divider)' }}>·</span>
      <span className="flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
        <Star className="w-3 h-3" style={{ color: '#D4A830', fill: '#D4A830' }} />
        4.8 avg
      </span>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  );
}

/* ── Desktop right panel ─────────────────────────────────────────── */
const queueItems = [
  { initials: 'AK', name: 'Aryan K.',  status: 'pitching', color: '#1D4ED8' },
  { initials: 'PM', name: 'Priya M.',  status: 'waiting',  color: '#6D28D9' },
  { initials: 'SR', name: 'Sana R.',   status: 'waiting',  color: '#0F766E' },
  { initials: 'DT', name: 'Dev T.',    status: 'waiting',  color: '#B45309' },
];

function DesktopArt() {
  return (
    <div
      className="hidden lg:flex flex-col justify-center h-full px-10 py-12"
      style={{
        background: 'linear-gradient(160deg, #0E1E48 0%, #080F22 100%)',
        borderLeft: '1px solid rgba(59,111,245,0.15)',
      }}
    >
      {/* Live pill */}
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold mb-6 self-start"
        style={{ backgroundColor: 'rgba(34,197,94,0.12)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.2)' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-green-500" style={{ animation: 'pulse 1.5s infinite' }} />
        Live right now
        <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
      </div>

      <h2
        className="text-2xl font-extrabold mb-1.5"
        style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFFFFF' }}
      >
        The queue is live.
      </h2>
      <p className="text-xs mb-6" style={{ color: 'rgba(216,226,248,0.5)', fontFamily: "'DM Sans', sans-serif" }}>
        Founders are pitching. Investors are deciding.
      </p>

      {/* Queue */}
      <div className="space-y-2 mb-6">
        {queueItems.map((item, i) => (
          <div
            key={item.initials}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
            style={{
              backgroundColor: item.status === 'pitching' ? 'rgba(59,111,245,0.15)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${item.status === 'pitching' ? 'rgba(59,111,245,0.3)' : 'rgba(255,255,255,0.06)'}`,
            }}
          >
            <span className="w-5 text-center text-[10px] font-bold flex-shrink-0"
              style={{ color: item.status === 'pitching' ? '#6090FF' : 'rgba(255,255,255,0.25)' }}>
              #{i + 1}
            </span>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
              style={{ backgroundColor: item.color }}>
              {item.initials}
            </div>
            <span className="flex-1 text-xs font-medium truncate" style={{ color: '#E8EAF0' }}>{item.name}</span>
            {item.status === 'pitching' ? (
              <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: 'rgba(34,197,94,0.15)', color: '#22C55E' }}>
                <span className="w-1 h-1 rounded-full bg-green-500" />
                Live
              </span>
            ) : (
              <span className="text-[10px] flex-shrink-0" style={{ color: 'rgba(255,255,255,0.2)' }}>Waiting</span>
            )}
          </div>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 p-3 rounded-xl"
        style={{ backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        {[
          { icon: Zap,   value: '12', label: 'Today' },
          { icon: Users, value: '3',  label: 'Live'  },
          { icon: Star,  value: '4.8',label: 'Rating' },
        ].map(({ icon: Icon, value, label }) => (
          <div key={label} className="text-center">
            <Icon className="w-3.5 h-3.5 mx-auto mb-1" style={{ color: '#3B6FF5' }} />
            <p className="text-base font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFF' }}>{value}</p>
            <p className="text-[9px]" style={{ color: 'rgba(216,226,248,0.4)' }}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Page ──────────────────────────────────────────────────────────── */
export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.user, data.token);
      toast.success('Welcome back!');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg)' }}>

      {/* ── Left / main form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 lg:max-w-[500px] w-full">

        {/* Logo */}
        <div className="w-full max-w-sm mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <StarTalkLogo />
          </Link>
        </div>

        <div className="w-full max-w-sm">
          {/* Mobile stats bar */}
          <MobileStatBar />

          <h1 className="text-2xl font-extrabold mb-1"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Welcome back
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
            Sign in to your StarTalk account
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
                Email
              </label>
              <input type="email" className="input" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required placeholder="you@example.com" />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input type={showPassword ? 'text' : 'password'} className="input"
                  style={{ paddingRight: '44px' }}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required placeholder="••••••••" />
                <SharkToggle visible={showPassword} onClick={() => setShowPassword(v => !v)} />
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="btn-primary w-full py-3 rounded-xl text-sm font-semibold">
              {loading
                ? <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Signing in…
                  </span>
                : 'Sign in'}
            </button>
          </form>

          <p className="mt-3 text-center text-sm">
            <Link href="/forgot-password" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
              Forgot password?
            </Link>
          </p>
          <p className="mt-3 text-center text-sm" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
            Don't have an account?{' '}
            <Link href="/register" className="font-semibold" style={{ color: 'var(--primary)' }}>Create one</Link>
          </p>
        </div>
      </div>

      {/* ── Right: desktop art ── */}
      <div className="hidden lg:block flex-1">
        <DesktopArt />
      </div>

    </div>
  );
}
