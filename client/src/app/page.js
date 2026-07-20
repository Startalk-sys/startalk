'use client';
import Link from 'next/link';
import { useTheme } from '@/context/ThemeContext';
import {
  Video, Users, Star, Sun, Moon, ArrowRight, Zap, Shield,
  CheckCircle, TrendingUp, MessageCircle, Bell, Heart, Send,
} from 'lucide-react';
import Reveal from '@/components/Reveal';

function StarTalkLogo({ size = 'md' }) {
  const height = size === 'sm' ? 22 : 30;
  return (
    <img src="/logo.svg" alt="StarTalk" style={{ display: 'block', height: `${height}px`, width: 'auto', filter: 'var(--logo-filter)' }} />
  );
}

/* ── Hero mockup ── */
function MockSessionCard() {
  return (
    <div className="relative w-full max-w-lg mx-auto" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div className="rounded-2xl overflow-hidden shadow-2xl" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between px-4 py-3" style={{ backgroundColor: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: 'rgba(34,197,94,0.12)', color: '#22C55E' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            Live Session
          </div>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>1:42 remaining</span>
        </div>
        <div className="grid grid-cols-2 gap-2 p-3" style={{ backgroundColor: '#0A0A14' }}>
          <div className="relative rounded-xl overflow-hidden" style={{ aspectRatio: '4/3', backgroundColor: '#111827' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white" style={{ backgroundColor: '#1E3A8A' }}>RS</div>
            </div>
            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-semibold text-white" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>Rahul S. · Investor</div>
          </div>
          <div className="relative rounded-xl overflow-hidden" style={{ aspectRatio: '4/3', backgroundColor: '#0F172A' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white" style={{ backgroundColor: '#1D4ED8' }}>AK</div>
            </div>
            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-semibold text-white" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>Aryan K. · Founder</div>
          </div>
        </div>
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
      <div className="absolute -top-3 -right-3 flex items-center gap-2 px-3 py-2 rounded-xl shadow-lg text-xs font-semibold" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', color: '#D4A830' }}>
        <CheckCircle className="w-3.5 h-3.5" />
        Verified Investor
      </div>
      <div className="absolute -bottom-4 -left-4 px-4 py-3 rounded-xl shadow-lg" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', minWidth: '160px' }}>
        <p className="text-[10px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>YOUR POSITION</p>
        <p className="text-2xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}>#3</p>
        <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>~4 min wait</p>
      </div>
    </div>
  );
}

/* ── Profile match mockup ── */
function MockMatchCard() {
  return (
    <div className="rounded-2xl p-4 shadow-lg w-full" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontFamily: "'DM Sans', sans-serif" }}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--primary)' }}>New Match</span>
        <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: 'rgba(59,111,245,0.12)', color: 'var(--primary)' }}>94% fit</span>
      </div>
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0" style={{ backgroundColor: '#D4A830' }}>VK</div>
        <div>
          <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Vikram K.</p>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Series A · Fintech · Mumbai</p>
        </div>
      </div>
      <div className="flex gap-1.5 flex-wrap mb-3">
        {['Fintech', 'SaaS', 'B2B'].map(t => (
          <span key={t} className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>{t}</span>
        ))}
      </div>
      <div className="flex gap-2">
        <button className="flex-1 py-1.5 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: 'var(--primary)' }}>Send Request</button>
        <button className="flex-1 py-1.5 rounded-lg text-xs font-semibold" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>Skip</button>
      </div>
    </div>
  );
}

/* ── Timer mockup ── */
function MockTimerCard() {
  return (
    <div className="rounded-2xl p-4 shadow-lg w-full" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontFamily: "'DM Sans', sans-serif" }}>
      <div className="flex items-center gap-2 mb-3">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
        <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#22C55E' }}>Live Now</span>
      </div>
      <div className="flex items-center justify-center mb-3">
        <div className="relative w-20 h-20">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--border)" strokeWidth="6" />
            <circle cx="40" cy="40" r="34" fill="none" stroke="#3B6FF5" strokeWidth="6"
              strokeDasharray="213.6" strokeDashoffset="53.4" strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>1:42</span>
            <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>remaining</span>
          </div>
        </div>
      </div>
      <div className="rounded-lg px-3 py-2 text-center" style={{ backgroundColor: 'var(--surface)' }}>
        <p className="text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>120 seconds. No decks. Just talk.</p>
      </div>
    </div>
  );
}

/* ── Review mockup ── */
function MockReviewCard() {
  return (
    <div className="rounded-2xl p-4 shadow-lg w-full" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontFamily: "'DM Sans', sans-serif" }}>
      <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>Session Review</p>
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: '#1E3A8A' }}>RS</div>
        <div>
          <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>Rahul S.</p>
          <div className="flex gap-0.5 mt-0.5">
            {[1,2,3,4,5].map(i => <Star key={i} className="w-3 h-3" style={{ color: '#D4A830', fill: '#D4A830' }} />)}
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed mb-3" style={{ color: 'var(--text-secondary)' }}>
        "Strong product vision. Clear on the problem. Will follow up next week."
      </p>
      <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
        <CheckCircle className="w-3 h-3 flex-shrink-0" style={{ color: '#22C55E' }} />
        <span className="text-[10px] font-semibold" style={{ color: '#22C55E' }}>Investor marked interested</span>
      </div>
    </div>
  );
}

/* ── Smart match mockup ── */
function MockSmartMatchMini() {
  const candidates = [
    { initials: 'PK', color: '#7C3AED', name: 'Priya K.', niche: 'EdTech · Seed', score: 97 },
    { initials: 'MS', color: '#D4A830', name: 'Mohit S.', niche: 'HealthTech · Pre-A', score: 91 },
    { initials: 'RJ', color: '#059669', name: 'Riya J.', niche: 'SaaS · Series A', score: 85 },
  ];
  return (
    <div className="rounded-2xl p-4 shadow-lg w-full" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontFamily: "'DM Sans', sans-serif" }}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--primary)' }}>Top Matches</span>
        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>AI ranked</span>
      </div>
      <div className="flex flex-col gap-2">
        {candidates.map(({ initials, color, name, niche, score }, i) => (
          <div key={name} className="flex items-center gap-2.5 px-3 py-2 rounded-xl" style={{ backgroundColor: i === 0 ? 'rgba(59,111,245,0.07)' : 'var(--surface)', border: i === 0 ? '1px solid rgba(59,111,245,0.2)' : '1px solid transparent' }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0" style={{ backgroundColor: color }}>{initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>{name}</p>
              <p className="text-[9px] truncate" style={{ color: 'var(--text-muted)' }}>{niche}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <div className="w-8 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border)' }}>
                <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: i === 0 ? 'var(--primary)' : '#94a3b8' }} />
              </div>
              <span className="text-[9px] font-bold" style={{ color: i === 0 ? 'var(--primary)' : 'var(--text-muted)' }}>{score}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Community feed mockup ── */
function MockCommunityCard() {
  return (
    <div className="rounded-2xl overflow-hidden shadow-2xl w-full" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontFamily: "'DM Sans', sans-serif" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface)' }}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary)' }}>
            <Users className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>Investor Community</span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: 'rgba(34,197,94,0.12)', color: '#22C55E' }}>● 142 online</span>
      </div>

      {/* Post 1 */}
      <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ backgroundColor: '#D4A830' }}>VK</div>
          <div>
            <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>Vikram K. <span className="font-normal" style={{ color: 'var(--text-muted)' }}>· Investor</span></p>
            <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>2m ago</p>
          </div>
        </div>
        <p className="text-xs leading-relaxed mb-2" style={{ color: 'var(--text-secondary)' }}>
          Just had 3 incredible founder pitches this morning. The fintech space is moving fast 🚀
        </p>
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <Heart className="w-3 h-3" /> 24
          </button>
          <button className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <MessageCircle className="w-3 h-3" /> 8
          </button>
        </div>
      </div>

      {/* Post 2 */}
      <div className="px-4 py-3">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ backgroundColor: '#1D4ED8' }}>AK</div>
          <div>
            <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>Aryan K. <span className="font-normal" style={{ color: 'var(--text-muted)' }}>· Founder</span></p>
            <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>15m ago</p>
          </div>
        </div>
        <p className="text-xs leading-relaxed mb-2" style={{ color: 'var(--text-secondary)' }}>
          Got my first investor connection through StarTalk today. This platform is different 🙌
        </p>
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--primary)' }}>
            <Heart className="w-3 h-3" style={{ fill: 'var(--primary)' }} /> 41
          </button>
          <button className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <MessageCircle className="w-3 h-3" /> 12
          </button>
        </div>
      </div>

      {/* Compose bar */}
      <div className="px-4 py-3 flex items-center gap-2" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)' }}>
        <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0" style={{ backgroundColor: '#22C55E' }}>Y</div>
        <div className="flex-1 rounded-full px-3 py-1.5 text-[10px]" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          Share something with the community…
        </div>
        <Send className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
      </div>
    </div>
  );
}

const features = [
  {
    icon: Video,
    title: '120-Second Pitches',
    desc: 'No decks. No cold emails. Just a live face-to-face pitch that gets to the point.',
    mockup: <MockTimerCard />,
  },
  {
    icon: Users,
    title: 'Verified Investors',
    desc: 'Every investor is identity-verified. No fake interest, no time wasters.',
    mockup: <MockMatchCard />,
  },
  {
    icon: Zap,
    title: 'Smart Matching',
    desc: 'Algorithm ranks founders by niche alignment, stage fit, and profile quality.',
    mockup: <MockSmartMatchMini />,
  },
  {
    icon: Shield,
    title: 'Mandatory Reviews',
    desc: 'Both sides rate each session. Accountability is built into every interaction.',
    mockup: <MockReviewCard />,
  },
];

const steps = [
  {
    num: '01',
    title: 'Build your profile',
    desc: 'Tell us your role, niche, and what you are looking for. Takes under 5 minutes.',
  },
  {
    num: '02',
    title: 'Get matched',
    desc: 'Our algorithm surfaces the right investors or founders based on real fit — not luck.',
  },
  {
    num: '03',
    title: 'Go live',
    desc: 'Join a 120-second live session. No scheduling, no decks. Just a real conversation.',
  },
];

export default function HomePage() {
  const { theme, toggle } = useTheme();

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>

      {/* ── Navbar ── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', backdropFilter: 'blur(12px)' }}
      >
        <Link href="/" className="flex items-center flex-shrink-0">
          <StarTalkLogo />
        </Link>
        <div className="hidden md:flex items-center gap-8">
          {[
            { label: 'Features',     id: 'features' },
            { label: 'How it works', id: 'how-it-works' },
            { label: 'Community',    id: 'community' },
            { label: 'For Investors',id: 'cta' },
          ].map(({ label, id }) => (
            <span key={label} className="text-sm font-medium cursor-pointer transition-colors" style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={e => e.target.style.color = 'var(--text-primary)'}
              onMouseLeave={e => e.target.style.color = 'var(--text-secondary)'}
              onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}
            >{label}</span>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={toggle} className="btn-ghost p-2 rounded-full">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link href="/login" className="btn-ghost text-sm px-4 py-2 hidden sm:inline-flex">Log in</Link>
          <Link href="/register" className="btn-primary text-sm px-5 py-2.5 rounded-xl">Get Started</Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-28 pb-20 px-8 md:px-16 lg:px-24">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16 lg:gap-20">
          <Reveal direction="up" delay={0} className="flex-1 lg:max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6"
              style={{ backgroundColor: 'var(--primary-50)', color: 'var(--primary)', border: '1px solid var(--primary-100)', fontFamily: "'DM Sans', sans-serif" }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--primary)' }} />
              Now in beta — limited access
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] mb-6"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Where startups<br />get funded.{' '}
              <span style={{ color: 'var(--primary)' }}>Live.</span>
            </h1>
            <p className="text-lg leading-relaxed mb-10 max-w-md"
              style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
              StarTalk replaces pitch decks and cold emails with 120-second live video sessions —
              spontaneous, structured, and built for real decisions.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Link href="/register?role=startup" className="btn-primary text-base px-6 py-3 rounded-xl inline-flex items-center gap-2">
                I'm a Founder <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/register?role=investor" className="btn-secondary text-base px-6 py-3 rounded-xl">I'm an Investor</Link>
              <Link href="/register?role=newbie" className="btn-secondary text-base px-6 py-3 rounded-xl">I'm a Newbie</Link>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {[
                { icon: Shield, text: 'Verified investors only' },
                { icon: Zap,    text: '120-second sessions' },
                { icon: Star,   text: 'Mandatory reviews' },
              ].map(({ icon: Icon, text }) => (
                <span key={text} className="flex items-center gap-1.5 text-sm"
                  style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
                  <Icon className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  {text}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal direction="right" delay={150} className="flex-1 w-full lg:max-w-lg pb-6 pr-6">
            <MockSessionCard />
          </Reveal>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="border-t py-20 px-8 md:px-16 lg:px-24" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
        <div className="max-w-7xl mx-auto">
          <Reveal direction="up" delay={0}>
            <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--primary)', fontFamily: "'DM Sans', sans-serif" }}>Why StarTalk</p>
            <h2 className="text-3xl font-bold mb-12" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Built different, on purpose
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map(({ icon: Icon, title, desc, mockup }, i) => (
              <Reveal key={title} direction="up" delay={i * 100}>
                <div className="card card-hover p-5 flex flex-col gap-4 h-full">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--primary-100)' }}>
                    <Icon className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                  </div>
                  <div>
                    <h3 className="font-bold text-base mb-1.5" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{desc}</p>
                  </div>
                  {mockup && <div className="mt-auto pt-2">{mockup}</div>}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="border-t py-20 px-8 md:px-16 lg:px-24" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">

          {/* Left — steps */}
          <div className="flex-1">
            <Reveal direction="up" delay={0}>
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--primary)', fontFamily: "'DM Sans', sans-serif" }}>How it works</p>
              <h2 className="text-3xl font-bold mb-10" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                From sign-up to funding conversation in minutes
              </h2>
            </Reveal>
            <div className="flex flex-col gap-8">
              {steps.map(({ num, title, desc }, i) => (
                <Reveal key={num} direction="left" delay={i * 100}>
                  <div className="flex items-start gap-5">
                    <div className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-sm"
                      style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                      {num}
                    </div>
                    <div>
                      <h3 className="font-bold text-base mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{title}</h3>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>{desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Right — match mockup */}
          <Reveal direction="right" delay={150} className="flex-1 w-full lg:max-w-sm">
            <div className="flex flex-col gap-4">
              {/* Notification float */}
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl shadow-md self-end"
                style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontFamily: "'DM Sans', sans-serif" }}>
                <Bell className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>New investor match — 94% fit</p>
              </div>
              <MockMatchCard />
              {/* Stat pills */}
              <div className="flex gap-3">
                <div className="flex-1 rounded-xl px-4 py-3 text-center" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
                  <p className="text-xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}>2.4k+</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>Active investors</p>
                </div>
                <div className="flex-1 rounded-xl px-4 py-3 text-center" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
                  <p className="text-xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#22C55E' }}>89%</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>Response rate</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Community ── */}
      <section id="community" className="border-t py-20 px-8 md:px-16 lg:px-24" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row-reverse items-center gap-16">

          {/* Right — text */}
          <div className="flex-1">
            <Reveal direction="up" delay={0}>
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--primary)', fontFamily: "'DM Sans', sans-serif" }}>Community</p>
              <h2 className="text-3xl font-bold mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                Learn from founders and investors in real time
              </h2>
              <p className="text-base leading-relaxed mb-8" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
                Join communities for investors, startup founders, and newbies. Share wins, ask questions, and build your network beyond the pitch.
              </p>
            </Reveal>
            <Reveal direction="up" delay={100}>
              <div className="flex flex-col gap-3">
                {[
                  { emoji: '💼', label: 'Investor Community', count: '1.2k members' },
                  { emoji: '🚀', label: 'Startup Founders',   count: '3.8k members' },
                  { emoji: '🌱', label: 'Newbie Hub',         count: '5.1k members' },
                ].map(({ emoji, label, count }) => (
                  <div key={label} className="flex items-center gap-3 px-4 py-3 rounded-xl"
                    style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
                    <span className="text-xl">{emoji}</span>
                    <div className="flex-1">
                      <p className="text-sm font-bold" style={{ color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>{label}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>{count}</p>
                    </div>
                    <TrendingUp className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/* Left — community feed mockup */}
          <Reveal direction="left" delay={150} className="flex-1 w-full lg:max-w-md">
            <MockCommunityCard />
          </Reveal>
        </div>
      </section>

      {/* ── CTA ── */}
      <section id="cta" className="py-24 px-8 md:px-16 lg:px-24">
        <Reveal direction="up" delay={0}>
          <div className="max-w-7xl mx-auto rounded-3xl px-10 py-16 flex flex-col md:flex-row items-center justify-between gap-8"
            style={{ background: 'linear-gradient(135deg, #0E1E48 0%, #0A1630 50%, #080F22 100%)', border: '1px solid rgba(59,111,245,0.2)' }}>
            <div>
              <h2 className="text-4xl font-extrabold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFFFFF' }}>
                Ready to pitch?
              </h2>
              <p className="text-base" style={{ color: 'rgba(216,226,248,0.7)', fontFamily: "'DM Sans', sans-serif" }}>
                Build your profile, get matched, and go live — all in under 10 minutes.
              </p>
            </div>
            <Link href="/register" className="btn-primary text-base px-8 py-3.5 rounded-xl inline-flex items-center gap-2 flex-shrink-0">
              Create your account <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t py-8 px-8 md:px-16 lg:px-24 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm"
        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
        <div className="flex items-center gap-2">
          <StarTalkLogo size="sm" />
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
