'use client';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { TrendingUp, CheckCircle, ArrowLeft, Star, Video, Users, Zap } from 'lucide-react';

const steps = [
  { n: 1, title: 'Build Your Network', desc: 'Connect with founders and investors in the community. Learn how deals are made and what investors look for.' },
  { n: 2, title: 'Learn the Craft', desc: 'Attend pitch sessions as an observer, ask questions, and understand what separates funded startups from the rest.' },
  { n: 3, title: 'Upgrade Your Account', desc: "Once you're ready, apply to become a verified Investor. Fill in your investment background and get reviewed by our team." },
];

const pitches = [
  { initials: 'AK', color: '#1D4ED8', name: 'Aryan K.', niche: 'Fintech · Seed',      score: 94, status: 'live'    },
  { initials: 'PM', color: '#7C3AED', name: 'Priya M.', niche: 'EdTech · Pre-A',      score: 88, status: 'waiting' },
  { initials: 'SR', color: '#059669', name: 'Sana R.',  niche: 'HealthTech · Seed',    score: 81, status: 'waiting' },
  { initials: 'DT', color: '#B45309', name: 'Dev T.',   niche: 'SaaS · Series A',      score: 76, status: 'waiting' },
];

function InvestorMockup() {
  return (
    <div
      className="hidden lg:flex flex-col justify-center h-full px-10 py-12"
      style={{ background: 'linear-gradient(160deg,#0E1E48 0%,#080F22 100%)', borderLeft: '1px solid rgba(59,111,245,0.15)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: '#3B6FF5' }}>Investor Dashboard</p>
          <h2 className="text-xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFF' }}>Today's Pitch Queue</h2>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'rgba(34,197,94,0.12)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.2)' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          Live
        </div>
      </div>

      {/* Pitch list */}
      <div className="space-y-2 mb-6">
        {pitches.map((p, i) => (
          <div key={p.initials} className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
            style={{ backgroundColor: p.status === 'live' ? 'rgba(59,111,245,0.14)' : 'rgba(255,255,255,0.04)', border: `1px solid ${p.status === 'live' ? 'rgba(59,111,245,0.3)' : 'rgba(255,255,255,0.06)'}` }}>
            <span className="w-5 text-center text-[10px] font-bold flex-shrink-0" style={{ color: p.status === 'live' ? '#6090FF' : 'rgba(255,255,255,0.25)' }}>#{i + 1}</span>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0" style={{ backgroundColor: p.color }}>{p.initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate" style={{ color: '#E8EAF0' }}>{p.name}</p>
              <p className="text-[9px] truncate" style={{ color: 'rgba(216,226,248,0.4)' }}>{p.niche}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="text-[9px] font-bold" style={{ color: p.status === 'live' ? '#3B6FF5' : 'rgba(255,255,255,0.25)' }}>{p.score}%</div>
              {p.status === 'live'
                ? <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(34,197,94,0.15)', color: '#22C55E' }}><span className="w-1 h-1 rounded-full bg-green-500" />Live</span>
                : <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.2)' }}>Waiting</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Decision card */}
      <div className="rounded-2xl p-4 mb-5" style={{ backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'rgba(216,226,248,0.4)' }}>Last session review</p>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ backgroundColor: '#1D4ED8' }}>AK</div>
          <div className="flex-1">
            <p className="text-xs font-bold" style={{ color: '#E8EAF0' }}>Aryan K. · Fintech</p>
            <div className="flex gap-0.5 mt-0.5">{[1,2,3,4,5].map(i => <Star key={i} className="w-2.5 h-2.5" style={{ color: '#D4A830', fill: '#D4A830' }} />)}</div>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.2)' }}>
            <CheckCircle className="w-3 h-3" style={{ color: '#22C55E' }} />
            <span className="text-[9px] font-bold" style={{ color: '#22C55E' }}>Interested</span>
          </div>
        </div>
        <p className="text-[10px] leading-relaxed" style={{ color: 'rgba(216,226,248,0.45)' }}>"Strong vision. Will follow up next week with term sheet."</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: Video, value: '24', label: 'Pitches seen' },
          { icon: Zap,   value: '6',  label: 'Interested'  },
          { icon: Star,  value: '4.9',label: 'Your rating'  },
        ].map(({ icon: Icon, value, label }) => (
          <div key={label} className="rounded-xl p-2.5 text-center" style={{ backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <Icon className="w-3.5 h-3.5 mx-auto mb-1" style={{ color: '#3B6FF5' }} />
            <p className="text-sm font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFF' }}>{value}</p>
            <p className="text-[9px]" style={{ color: 'rgba(216,226,248,0.35)' }}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BecomeInvestorPage() {
  const router = useRouter();

  return (
    <div className="page-shell">
      <Navbar />
      <div className="min-h-[calc(100vh-64px)] flex">

        {/* Left: content */}
        <main className="flex-1 lg:max-w-[560px] px-5 py-10 overflow-y-auto">
          <button onClick={() => router.push('/dashboard')}
            className="flex items-center gap-1.5 text-sm mb-8 btn-ghost px-2 py-1 rounded-lg"
            style={{ color: 'var(--text-secondary)' }}>
            <ArrowLeft className="w-4 h-4" /> Back
          </button>

          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5" style={{ backgroundColor: 'var(--primary-100)' }}>
            <TrendingUp className="w-7 h-7" style={{ color: 'var(--primary)' }} />
          </div>

          <h1 className="text-3xl font-extrabold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Become an Investor
          </h1>
          <p className="text-base mb-8 leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
            StarTalk investors get direct access to vetted founders through 120-second live pitch sessions. Here's how to get started on your path to investing.
          </p>

          {/* Mobile stats strip */}
          <div className="lg:hidden flex items-center gap-4 px-4 py-3 rounded-xl mb-8 text-xs" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
            {[{ icon: Video, v: '24', l: 'Pitches / mo' }, { icon: Zap, v: '6', l: 'Avg interest' }, { icon: Users, v: '2.4k+', l: 'Investors' }].map(({ icon: Icon, v, l }) => (
              <div key={l} className="flex-1 text-center">
                <Icon className="w-3.5 h-3.5 mx-auto mb-0.5" style={{ color: 'var(--primary)' }} />
                <p className="font-extrabold text-sm" style={{ color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>{v}</p>
                <p style={{ color: 'var(--text-muted)' }}>{l}</p>
              </div>
            ))}
          </div>

          <div className="space-y-4 mb-10">
            {steps.map(({ n, title, desc }) => (
              <div key={n} className="card p-5 flex items-start gap-4">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary)', color: '#fff', fontFamily: "'Space Grotesk', sans-serif" }}>{n}</div>
                <div>
                  <p className="font-bold text-sm mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{title}</p>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="card p-5 mb-6" style={{ border: '1.5px solid var(--primary-100)', backgroundColor: 'var(--primary-50)' }}>
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'var(--primary)' }} />
              <div>
                <p className="text-sm font-bold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Ready to apply?</p>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  To become a verified investor, email our team with a brief background on your investment experience. Verification takes up to 24 hours.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a href="mailto:talkstar451@gmail.com?subject=Investor%20Upgrade%20Request" className="btn-primary px-6 py-3 rounded-lg text-center">
              Apply via Email →
            </a>
            <button onClick={() => router.push('/community')} className="btn-secondary px-6 py-3 rounded-lg">
              Start in the Investor Community
            </button>
          </div>
        </main>

        {/* Right: mockup panel */}
        <div className="hidden lg:block flex-1">
          <InvestorMockup />
        </div>

      </div>
    </div>
  );
}
