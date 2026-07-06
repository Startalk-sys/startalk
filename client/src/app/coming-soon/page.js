'use client';
import { useState, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';
import api from '@/lib/api';
import {
  Rocket, Sun, Moon, ArrowRight, CheckCircle,
  Mail, Zap, Clock, FileText, Inbox, TrendingDown,
} from 'lucide-react';

const FOUNDER_PAINS = [
  { icon: Mail,         text: 'Your cold email has a 3% open rate — and that\'s a good week.' },
  { icon: FileText,     text: 'Your pitch deck gets 47 seconds of attention before the tab closes.' },
  { icon: Clock,        text: 'You\'ve been "circling back" for six months on a maybe.' },
];

const INVESTOR_PAINS = [
  { icon: Inbox,        text: 'You\'ve read 500 decks this quarter. Maybe three were worth your time.' },
  { icon: TrendingDown, text: 'Half the founders who reach you misrepresent their stage or ask.' },
  { icon: Clock,        text: 'Great companies slipped through because your inbox was full.' },
];

const HOW_STEPS = [
  {
    n: '01',
    title: 'A verified founder. A verified investor.',
    desc:  'Every account on both sides is reviewed before they ever get in a room together. No fake interest. No time wasters.',
  },
  {
    n: '02',
    title: '120 seconds. No slides. No prep.',
    desc:  'A live face-to-face call where the founder pitches and the investor decides — in real time, on the call.',
  },
  {
    n: '03',
    title: 'Both sides rate the session.',
    desc:  'Accountability is built in. Every interaction builds a track record. Bad actors surface fast.',
  },
];

export default function ComingSoonPage() {
  const { theme, toggle } = useTheme();
  const [email, setEmail]         = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [count, setCount]         = useState(null);

  useEffect(() => {
    api.get('/waitlist/count').then((r) => setCount(r.data.count)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/waitlist', { email: email.trim() });
      setSubmitted(true);
      setCount(data.total);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>

      {/* ── Nav ── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary)' }}>
            <Rocket className="w-4 h-4 text-white" />
          </div>
          <span className="text-xl font-extrabold tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}>
            StarTalk
          </span>
        </div>
        <button onClick={toggle} className="btn-ghost p-2 rounded-full">
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-36 pb-24 px-6 text-center max-w-3xl mx-auto">
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-6"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
        >
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--primary)' }} />
          Coming soon — join the founding cohort
        </div>

        <h1
          className="text-5xl md:text-6xl font-extrabold tracking-tight leading-tight mb-6"
          style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
        >
          Founders pitch live.{' '}
          <span style={{ color: 'var(--primary)' }}>Investors decide</span>{' '}
          in real time.
        </h1>

        <p
          className="text-lg md:text-xl leading-relaxed mb-10 max-w-xl mx-auto"
          style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}
        >
          The first meeting has always been the hardest to get.
          We built a better one.
        </p>

        {/* ── Waitlist form ── */}
        {submitted ? (
          <div
            className="inline-flex flex-col items-center gap-3 px-8 py-6 rounded-2xl"
            style={{ backgroundColor: 'var(--primary-50)', border: '1.5px solid var(--primary-100)' }}
          >
            <CheckCircle className="w-8 h-8" style={{ color: 'var(--primary)' }} />
            <p className="font-bold text-base" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              You're on the list.
            </p>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              We'll reach out personally before launch.
              {count != null && ` You're among ${count.toLocaleString()} people who got here early.`}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
            <input
              type="email"
              className="input flex-1 rounded-xl text-sm"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              style={{ backgroundColor: 'var(--surface)' }}
              autoFocus
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-primary px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 flex-shrink-0"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>Get early access <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>
        )}
        {error && (
          <p className="mt-3 text-sm" style={{ color: '#dc2626' }}>{error}</p>
        )}
        {!submitted && count != null && count > 0 && (
          <p className="mt-4 text-xs" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
            {count.toLocaleString()} {count === 1 ? 'person' : 'people'} already on the list
          </p>
        )}
      </section>

      {/* ── Problem — two columns ── */}
      <section
        className="border-t py-20 px-6"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="max-w-5xl mx-auto">
          <h2
            className="text-2xl font-bold text-center mb-12"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
          >
            The same broken system. Two different sides of it.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

            {/* Founders */}
            <div className="card p-6">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-5"
                style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
              >
                For Founders
              </div>
              <div className="space-y-5">
                {FOUNDER_PAINS.map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ backgroundColor: 'var(--primary-100)' }}
                    >
                      <Icon className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
                      {text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Investors */}
            <div className="card p-6">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-5"
                style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
              >
                For Investors
              </div>
              <div className="space-y-5">
                {INVESTOR_PAINS.map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ backgroundColor: 'var(--primary-100)' }}
                    >
                      <Icon className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
                      {text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works (tease) ── */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <p
              className="text-xs font-bold uppercase tracking-widest mb-3"
              style={{ color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
            >
              How it works
            </p>
            <h2
              className="text-3xl font-extrabold"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
            >
              We built a better first meeting.
            </h2>
          </div>

          <div className="space-y-6">
            {HOW_STEPS.map(({ n, title, desc }) => (
              <div key={n} className="flex items-start gap-5">
                <div
                  className="text-2xl font-extrabold flex-shrink-0 w-12 text-right leading-none pt-0.5"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary-100)' }}
                >
                  {n}
                </div>
                <div
                  className="flex-1 card p-5"
                >
                  <h3
                    className="font-bold text-base mb-1.5"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
                  >
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bottom CTA ── */}
      <section
        className="border-t py-20 px-6 text-center"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="max-w-xl mx-auto">
          <Zap className="w-8 h-8 mx-auto mb-4" style={{ color: 'var(--primary)' }} />
          <h2
            className="text-3xl font-extrabold mb-3"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
          >
            Be first in the room.
          </h2>
          <p
            className="text-base mb-8 leading-relaxed"
            style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}
          >
            We're opening access to a small founding cohort — founders and investors who want to shape how this works before everyone else gets in.
          </p>

          {submitted ? (
            <div className="flex items-center justify-center gap-2" style={{ color: 'var(--primary)' }}>
              <CheckCircle className="w-5 h-5" />
              <span className="font-semibold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>You're already on the list.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
              <input
                type="email"
                className="input flex-1 rounded-xl text-sm"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                style={{ backgroundColor: 'var(--card)' }}
              />
              <button
                type="submit"
                disabled={loading}
                className="btn-primary px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 flex-shrink-0"
              >
                {loading
                  ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <>Join the waitlist <ArrowRight className="w-4 h-4" /></>
                }
              </button>
            </form>
          )}
          {error && <p className="mt-3 text-sm" style={{ color: '#dc2626' }}>{error}</p>}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer
        className="border-t py-6 px-6 text-center text-xs"
        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        © {new Date().getFullYear()} StarTalk. All rights reserved.
      </footer>
    </div>
  );
}
