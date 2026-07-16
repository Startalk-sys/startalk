'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Rocket, Zap, ShieldCheck, Lightbulb, ArrowRight, CheckCircle } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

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

/* ── Role data ─────────────────────────────────────────────────────── */
const roleData = {
  startup:  { icon: Rocket,     color: '#3B6FF5', bg: 'rgba(59,111,245,0.12)',  border: 'rgba(59,111,245,0.25)',  label: 'Founder',  desc: 'Pitch your idea live in 120 seconds to verified investors.',          perks: ['Live video pitching', 'Smart investor matching', 'Session reviews'] },
  investor: { icon: ShieldCheck, color: '#D4A830', bg: 'rgba(212,168,48,0.10)', border: 'rgba(212,168,48,0.22)',  label: 'Investor', desc: 'Discover and fund vetted startups through structured live sessions.',    perks: ['Verified identity badge', 'Queue of curated founders', 'Rate every pitch'] },
  newbie:   { icon: Lightbulb,  color: '#22C55E', bg: 'rgba(34,197,94,0.10)',   border: 'rgba(34,197,94,0.22)',   label: 'Newbie',   desc: 'Learn the startup world, connect with founders and investors.',       perks: ['Browse the community', 'Connect with mentors', 'Upgrade anytime'] },
};

/* ── Mobile role hint ──────────────────────────────────────────────── */
function MobileRoleHint({ role }) {
  const r = roleData[role];
  if (!r) return null;
  const Icon = r.icon;
  return (
    <div
      className="lg:hidden flex items-start gap-2.5 px-3 py-2.5 rounded-xl mb-4 text-xs"
      style={{ backgroundColor: r.bg, border: `1px solid ${r.border}` }}
    >
      <Icon className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: r.color }} />
      <span style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r.desc}</span>
    </div>
  );
}

/* ── Desktop right panel ─────────────────────────────────────────── */
function RegisterArt({ activeRole }) {
  return (
    <div
      className="hidden lg:flex flex-col justify-center h-full px-10 py-12"
      style={{
        background: 'linear-gradient(160deg, #0E1E48 0%, #080F22 100%)',
        borderLeft: '1px solid rgba(59,111,245,0.15)',
      }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-widest mb-2.5" style={{ color: '#3B6FF5' }}>
        Choose your path
      </p>
      <h2 className="text-2xl font-extrabold mb-1.5" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFFFFF' }}>
        Your role on StarTalk
      </h2>
      <p className="text-xs mb-7" style={{ color: 'rgba(216,226,248,0.5)', fontFamily: "'DM Sans', sans-serif" }}>
        Each role unlocks a different experience on the platform.
      </p>

      <div className="space-y-2.5">
        {Object.entries(roleData).map(([key, { icon: Icon, label, color, bg, border, desc, perks }]) => {
          const isActive = activeRole === key;
          return (
            <div
              key={key}
              className="rounded-2xl px-4 py-3.5"
              style={{
                backgroundColor: isActive ? bg : 'rgba(255,255,255,0.03)',
                border: `1px solid ${isActive ? border : 'rgba(255,255,255,0.07)'}`,
                transform: isActive ? 'scale(1.015)' : 'scale(1)',
                transition: 'all 0.3s ease',
              }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: isActive ? bg : 'rgba(255,255,255,0.05)', border: `1px solid ${isActive ? border : 'transparent'}` }}
                >
                  <Icon className="w-4 h-4" style={{ color: isActive ? color : 'rgba(255,255,255,0.35)' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold mb-0.5"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.4)' }}>
                    {label}
                  </p>
                  {isActive && (
                    <>
                      <p className="text-xs mb-2" style={{ color: 'rgba(216,226,248,0.6)', fontFamily: "'DM Sans', sans-serif" }}>
                        {desc}
                      </p>
                      <div className="space-y-1">
                        {perks.map(perk => (
                          <div key={perk} className="flex items-center gap-1.5">
                            <CheckCircle className="w-3 h-3 flex-shrink-0" style={{ color }} />
                            <span className="text-[10px]" style={{ color: 'rgba(216,226,248,0.7)' }}>{perk}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                {isActive && <ArrowRight className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color }} />}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] mt-5" style={{ color: 'rgba(216,226,248,0.25)', fontFamily: "'DM Sans', sans-serif" }}>
        You can upgrade your role at any time from your profile.
      </p>
    </div>
  );
}

/* ── Register form ─────────────────────────────────────────────────── */
function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [form, setForm] = useState({
    email: '',
    password: '',
    role: searchParams.get('role') || 'startup',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data.user, data.token);
      toast.success('Account created! Complete your profile.');
      router.push('/profile');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { value: 'startup',  label: 'Founder' },
    { value: 'investor', label: 'Investor' },
    { value: 'newbie',   label: 'Newbie' },
  ];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg)' }}>

      {/* ── Left: form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 lg:max-w-[500px] w-full">

        {/* Logo */}
        <div className="w-full max-w-sm mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--primary)' }}>
              <Rocket className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Star<span style={{ color: 'var(--primary)' }}>Talk</span>
            </span>
          </Link>
        </div>

        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-extrabold mb-1"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Create your account
          </h1>
          <p className="text-sm mb-5" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
            Join StarTalk and start connecting
          </p>

          {/* ── Role selector — tiny segmented pills ── */}
          <div className="mb-4">
            <p className="text-[11px] font-semibold mb-2 uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>I am a</p>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-full" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
              {roles.map(({ value, label }) => {
                const active = form.role === value;
                const rd = roleData[value];
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setForm({ ...form, role: value })}
                    className="text-[11px] font-semibold px-3 py-1 rounded-full transition-all"
                    style={{
                      fontFamily: "'DM Sans', sans-serif",
                      backgroundColor: active ? (rd?.color || 'var(--primary)') : 'transparent',
                      color: active ? '#ffffff' : 'var(--text-secondary)',
                      border: 'none',
                      lineHeight: 1,
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile role description */}
          <MobileRoleHint role={form.role} />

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
                  required placeholder="Min. 8 characters" minLength={8} />
                <SharkToggle visible={showPassword} onClick={() => setShowPassword(v => !v)} />
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="btn-primary w-full py-3 rounded-xl text-sm font-semibold">
              {loading
                ? <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Creating account…
                  </span>
                : 'Create account'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
            Already have an account?{' '}
            <Link href="/login" className="font-semibold" style={{ color: 'var(--primary)' }}>Sign in</Link>
          </p>
        </div>
      </div>

      {/* ── Right: desktop art ── */}
      <div className="hidden lg:block flex-1">
        <RegisterArt activeRole={form.role} />
      </div>

    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
