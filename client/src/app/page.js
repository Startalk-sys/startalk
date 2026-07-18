'use client';
import Link from 'next/link';
import { useTheme } from '@/context/ThemeContext';
import { Video, Users, Star, Sun, Moon, ArrowRight, Zap, Shield, CheckCircle } from 'lucide-react';

function StarTalkLogo({ size = 'md' }) {
  const h = size === 'sm' ? 22 : 28;
  const fs = size === 'sm' ? 20 : 26;
  const bub = size === 'sm' ? 20 : 26;
  const r = Math.round(bub * 0.3);
  const dot = size === 'sm' ? 2 : 2.6;
  const gap = size === 'sm' ? 3.5 : 4.5;
  const cx1 = bub / 2 - gap;
  const cx2 = bub / 2;
  const cx3 = bub / 2 + gap;
  const cy = bub * 0.44;
  const tailW = bub * 0.28;
  const tailH = bub * 0.22;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', lineHeight: 1, userSelect: 'none' }}>
      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: fs, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}>st</span>
      <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', margin: '0 1px', position: 'relative' }}>
        <svg width={bub} height={h} viewBox={`0 0 ${bub} ${h}`} fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
          <rect x="0" y="0" width={bub} height={bub} rx={r} ry={r} fill="#5B63F5" />
          <circle cx={cx1} cy={cy} r={dot} fill="white" />
          <circle cx={cx2} cy={cy} r={dot} fill="white" />
          <circle cx={cx3} cy={cy} r={dot} fill="white" />
          <polygon points={`${tailW},${bub} 0,${bub + tailH} 0,${bub}`} fill="#5B63F5" />
        </svg>
      </span>
      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: fs, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}>rtalk</span>
    </span>
  );
}

const features = [
  { icon: Video,  title: '120-Second Pitches', desc: 'No decks. No cold emails. Just a live face-to-face pitch that gets to the point.' },
  { icon: Users,  title: 'Verified Investors',  desc: 'Every investor is identity-verified. No fake interest, no time wasters.' },
  { icon: Zap,    title: 'Smart Matching',      desc: 'Algorithm ranks founders by niche alignment, stage fit, and profile quality.' },
  { icon: Shield, title: 'Mandatory Reviews',   desc: 'Both sides rate each session. Accountability is built into every interaction.' },
];

function MockSessionCard() {
  return (
    <div
      className="relative w-full max-w-lg mx-auto"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
    >
      {/* Main session card */}
      <div
        className="rounded-2xl overflow-hidden shadow-2xl"
        style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}
      >
        {/* Header bar */}
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ backgroundColor: 'var(--surface)', borderBottom: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
          </div>
          <div
            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
            style={{ backgroundColor: 'rgba(34,197,94,0.12)', color: '#22C55E' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            Live Session
          </div>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>1:42 remaining</span>
        </div>

        {/* Video grid */}
        <div className="grid grid-cols-2 gap-2 p-3" style={{ backgroundColor: '#0A0A14' }}>
          {/* Investor video */}
          <div className="relative rounded-xl overflow-hidden" style={{ aspectRatio: '4/3', backgroundColor: '#111827' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white" style={{ backgroundColor: '#1E3A8A' }}>
                RS
              </div>
            </div>
            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-semibold text-white" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
              Rahul S. · Investor
            </div>
          </div>
          {/* Founder video */}
          <div className="relative rounded-xl overflow-hidden" style={{ aspectRatio: '4/3', backgroundColor: '#0F172A' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white" style={{ backgroundColor: '#1D4ED8' }}>
                AK
              </div>
            </div>
            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-semibold text-white" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
              Aryan K. · Founder
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="px-4 py-3 flex items-center justify-between" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>12 founders waiting</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5" style={{ color: '#D4A830', fill: '#D4A830' }} />
            <span className="text-xs font-semibold" style={{ color: '#D4A830' }}>Review after session</span>
          </div>
        </div>
      </div>

      {/* Floating verified badge */}
      <div
        className="absolute -top-3 -right-3 flex items-center gap-2 px-3 py-2 rounded-xl shadow-lg text-xs font-semibold"
        style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', color: '#D4A830' }}
      >
        <CheckCircle className="w-3.5 h-3.5" />
        Verified Investor
      </div>

      {/* Floating queue card */}
      <div
        className="absolute -bottom-4 -left-4 px-4 py-3 rounded-xl shadow-lg"
        style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', minWidth: '160px' }}
      >
        <p className="text-[10px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>YOUR POSITION</p>
        <p className="text-2xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}>#3</p>
        <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>~4 min wait</p>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { theme, toggle } = useTheme();

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>

      {/* ── Navbar ── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b"
        style={{
          backgroundColor: 'var(--card)',
          borderColor: 'var(--border)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center flex-shrink-0">
          <StarTalkLogo />
        </Link>

        {/* Center links */}
        <div className="hidden md:flex items-center gap-8">
          {['Features', 'How it works', 'Community', 'For Investors'].map((l) => (
            <span
              key={l}
              className="text-sm font-medium cursor-pointer transition-colors"
              style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={e => e.target.style.color = 'var(--text-primary)'}
              onMouseLeave={e => e.target.style.color = 'var(--text-secondary)'}
            >
              {l}
            </span>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          <button onClick={toggle} className="btn-ghost p-2 rounded-full">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link href="/login" className="btn-ghost text-sm px-4 py-2 hidden sm:inline-flex">Log in</Link>
          <Link
            href="/register"
            className="btn-primary text-sm px-5 py-2.5 rounded-xl"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-28 pb-20 px-8 md:px-16 lg:px-24">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16 lg:gap-20">

          {/* Left — text */}
          <div className="flex-1 lg:max-w-xl">
            {/* Eyebrow */}
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6"
              style={{
                backgroundColor: 'var(--primary-50)',
                color: 'var(--primary)',
                border: '1px solid var(--primary-100)',
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--primary)' }} />
              Now in beta — limited access
            </div>

            {/* Headline */}
            <h1
              className="text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] mb-6"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
            >
              Where startups<br />
              get funded.{' '}
              <span style={{ color: 'var(--primary)' }}>Live.</span>
            </h1>

            {/* Subtext */}
            <p
              className="text-lg leading-relaxed mb-10 max-w-md"
              style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}
            >
              StarTalk replaces pitch decks and cold emails with 120-second live video sessions —
              spontaneous, structured, and built for real decisions.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Link
                href="/register?role=startup"
                className="btn-primary text-base px-6 py-3 rounded-xl inline-flex items-center gap-2"
              >
                I'm a Founder <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/register?role=investor"
                className="btn-secondary text-base px-6 py-3 rounded-xl"
              >
                I'm an Investor
              </Link>
              <Link
                href="/register?role=newbie"
                className="btn-secondary text-base px-6 py-3 rounded-xl"
              >
                I'm a Newbie
              </Link>
            </div>

            {/* Trust strip */}
            <div className="flex flex-wrap items-center gap-5">
              {[
                { icon: Shield, text: 'Verified investors only' },
                { icon: Zap,    text: '120-second sessions' },
                { icon: Star,   text: 'Mandatory reviews' },
              ].map(({ icon: Icon, text }) => (
                <span
                  key={text}
                  className="flex items-center gap-1.5 text-sm"
                  style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}
                >
                  <Icon className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  {text}
                </span>
              ))}
            </div>
          </div>

          {/* Right — mock UI */}
          <div className="flex-1 w-full lg:max-w-lg pb-6 pr-6">
            <MockSessionCard />
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section
        className="border-t py-20 px-8 md:px-16 lg:px-24"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="max-w-7xl mx-auto">
          <p
            className="text-xs font-semibold uppercase tracking-widest mb-3"
            style={{ color: 'var(--primary)', fontFamily: "'DM Sans', sans-serif" }}
          >
            Why StarTalk
          </p>
          <h2
            className="text-3xl font-bold mb-12"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
          >
            Built different, on purpose
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="card card-hover p-6 flex flex-col gap-4"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--primary-100)' }}
                >
                  <Icon className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                </div>
                <div>
                  <h3
                    className="font-bold text-base mb-1.5"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-8 md:px-16 lg:px-24">
        <div
          className="max-w-7xl mx-auto rounded-3xl px-10 py-16 flex flex-col md:flex-row items-center justify-between gap-8"
          style={{
            background: 'linear-gradient(135deg, #0E1E48 0%, #0A1630 50%, #080F22 100%)',
            border: '1px solid rgba(59,111,245,0.2)',
          }}
        >
          <div>
            <h2
              className="text-4xl font-extrabold mb-3"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFFFFF' }}
            >
              Ready to pitch?
            </h2>
            <p className="text-base" style={{ color: 'rgba(216,226,248,0.7)', fontFamily: "'DM Sans', sans-serif" }}>
              Build your profile, get matched, and go live — all in under 10 minutes.
            </p>
          </div>
          <Link
            href="/register"
            className="btn-primary text-base px-8 py-3.5 rounded-xl inline-flex items-center gap-2 flex-shrink-0"
          >
            Create your account <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer
        className="border-t py-8 px-8 md:px-16 lg:px-24 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm"
        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary)' }}>
            <Rocket className="w-3 h-3 text-white" />
          </div>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, color: 'var(--text-primary)' }}>StarTalk</span>
        </div>
        <span>© {new Date().getFullYear()} StarTalk. All rights reserved.</span>
        <div className="flex items-center gap-6">
          {['Privacy', 'Terms', 'Contact'].map(l => (
            <span key={l} className="cursor-pointer hover:underline">{l}</span>
          ))}
        </div>
      </footer>

    </div>
  );
}
