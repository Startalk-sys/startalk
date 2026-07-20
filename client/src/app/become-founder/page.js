'use client';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { Lightbulb, CheckCircle, ArrowLeft, Star, Users, Zap, Bell } from 'lucide-react';

const steps = [
  { n: 1, title: 'Explore the Community', desc: 'Join the Startup community and learn from founders who are actively pitching. See what makes a compelling pitch.' },
  { n: 2, title: 'Develop Your Idea', desc: 'Use the community resources, connect with experienced founders, and refine your startup concept before going live.' },
  { n: 3, title: 'Upgrade to Founder', desc: 'When your idea is ready, upgrade your account to a Founder profile and start pitching investors in live 120-second sessions.' },
];

function FounderMockup() {
  return (
    <div
      className="hidden lg:flex flex-col justify-center h-full px-10 py-12"
      style={{ background: 'linear-gradient(160deg,#0E1E48 0%,#080F22 100%)', borderLeft: '1px solid rgba(59,111,245,0.15)' }}
    >
      <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: '#3B6FF5' }}>Founder Experience</p>
      <h2 className="text-xl font-extrabold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#FFF' }}>Your pitch is live.</h2>
      <p className="text-xs mb-6" style={{ color: 'rgba(216,226,248,0.4)', fontFamily: "'DM Sans', sans-serif" }}>120 seconds. One investor. Real decision.</p>

      {/* Live session card */}
      <div className="rounded-2xl overflow-hidden mb-4" style={{ border: '1px solid rgba(59,111,245,0.25)' }}>
        <div className="flex items-center justify-between px-4 py-2.5" style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[11px] font-semibold" style={{ color: '#22C55E' }}>Live Session</span>
          </div>
          {/* Circular countdown */}
          <div className="relative w-9 h-9">
            <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
              <circle cx="18" cy="18" r="14" fill="none" stroke="#3B6FF5" strokeWidth="3"
                strokeDasharray="87.9" strokeDashoffset="21.9" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[9px] font-extrabold" style={{ color: '#FFF', fontFamily: "'Space Grotesk', sans-serif" }}>1:42</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-2.5" style={{ backgroundColor: '#0A0A14' }}>
          <div className="relative rounded-lg overflow-hidden" style={{ aspectRatio: '4/3', backgroundColor: '#111827' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: '#D4A830' }}>VK</div>
            </div>
            <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8px] font-semibold text-white" style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}>Vikram K. · Investor</div>
          </div>
          <div className="relative rounded-lg overflow-hidden" style={{ aspectRatio: '4/3', backgroundColor: '#0F172A' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: '#1D4ED8' }}>You</div>
            </div>
            <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8px] font-semibold text-white" style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}>You · Founder</div>
          </div>
        </div>
      </div>

      {/* Notification toasts */}
      <div className="space-y-2 mb-5">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl" style={{ backgroundColor: 'rgba(34,197,94,0.10)', border: '1px solid rgba(34,197,94,0.2)' }}>
          <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#22C55E' }} />
          <p className="text-[11px] font-semibold" style={{ color: '#22C55E' }}>Investor marked you as Interested!</p>
        </div>
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <Bell className="w-4 h-4 flex-shrink-0" style={{ color: '#3B6FF5' }} />
          <p className="text-[11px]" style={{ color: 'rgba(216,226,248,0.6)' }}>3 more investors in your queue</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: Zap,   value: '8',   label: 'Pitches done' },
          { icon: Users, value: '3',   label: 'Interested'   },
          { icon: Star,  value: '4.7', label: 'Avg review'   },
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

export default function BecomeFounderPage() {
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
            <Lightbulb className="w-7 h-7" style={{ color: 'var(--primary)' }} />
          </div>

          <h1 className="text-3xl font-extrabold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Build a Startup
          </h1>
          <p className="text-base mb-8 leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
            StarTalk founders pitch directly to verified investors in live 120-second sessions — no cold emails, no pitch decks. Here's your roadmap from idea to funded.
          </p>

          {/* Mobile stats strip */}
          <div className="lg:hidden flex items-center gap-4 px-4 py-3 rounded-xl mb-8 text-xs" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
            {[{ icon: Zap, v: '120s', l: 'Per pitch' }, { icon: Users, v: '2.4k+', l: 'Investors' }, { icon: Star, v: '4.8', l: 'Avg review' }].map(({ icon: Icon, v, l }) => (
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
                <p className="text-sm font-bold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Ready to launch?</p>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Email our team with a one-line description of your startup to request a Founder account upgrade. We'll get back to you within 24 hours.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a href="mailto:talkstar451@gmail.com?subject=Founder%20Upgrade%20Request" className="btn-primary px-6 py-3 rounded-lg text-center">
              Apply via Email →
            </a>
            <button onClick={() => router.push('/community')} className="btn-secondary px-6 py-3 rounded-lg">
              Start in the Startup Community
            </button>
          </div>
        </main>

        {/* Right: mockup panel */}
        <div className="hidden lg:block flex-1">
          <FounderMockup />
        </div>

      </div>
    </div>
  );
}
