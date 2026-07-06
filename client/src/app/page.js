'use client';
import Link from 'next/link';
import { useTheme } from '@/context/ThemeContext';
import { Rocket, Video, Users, Star, Sun, Moon, ArrowRight, Zap, Shield } from 'lucide-react';

const features = [
  { icon: Video,  title: '120-Second Pitches', desc: 'No decks. No cold emails. Just a live face-to-face pitch that gets to the point.' },
  { icon: Users,  title: 'Verified Investors',  desc: 'Every investor on the platform is identity-verified. No fake interest, no time wasters.' },
  { icon: Zap,    title: 'Smart Matching',      desc: 'Algorithm ranks founders by niche alignment, stage fit, and profile quality.' },
  { icon: Shield, title: 'Mandatory Reviews',   desc: 'Both sides rate each session. Accountability is built into every interaction.' },
];

export default function HomePage() {
  const { theme, toggle } = useTheme();

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>

      {/* ── Nav ── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <Rocket className="w-4 h-4 text-white" />
          </div>
          <span
            className="text-xl font-extrabold tracking-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}
          >
            StarTalk
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={toggle} className="btn-ghost p-2 rounded-full">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link href="/login" className="btn-secondary text-sm px-4 py-2">Log in</Link>
          <Link href="/register" className="btn-primary text-sm px-4 py-2">Get started</Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-32 pb-24 px-6 text-center max-w-4xl mx-auto">
        <div
          className="badge badge-primary mb-5 text-xs px-3 py-1"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          Now in beta — limited access
        </div>

        <h1
          className="text-5xl md:text-6xl font-extrabold tracking-tight mb-6 leading-tight"
          style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
        >
          Where startups get funded.{' '}
          <span style={{ color: 'var(--primary)' }}>Live.</span>
        </h1>

        <p
          className="text-lg md:text-xl mb-10 max-w-2xl mx-auto leading-relaxed"
          style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}
        >
          StarTalk replaces pitch decks and cold emails with 120-second live video sessions —
          spontaneous, structured, and built for real decisions.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/register?role=startup"
            className="btn-primary text-base px-7 py-3 rounded-lg inline-flex items-center gap-2"
          >
            I'm a Founder <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/register?role=investor"
            className="btn-secondary text-base px-7 py-3 rounded-lg"
          >
            I'm an Investor
          </Link>
          <Link
            href="/register?role=newbie"
            className="btn-secondary text-base px-7 py-3 rounded-lg"
          >
            I'm a Newbie
          </Link>
        </div>

        {/* Social proof strip */}
        <div
          className="mt-12 flex items-center justify-center gap-6 text-sm"
          style={{ color: 'var(--text-muted)' }}
        >
          <span className="flex items-center gap-1.5">
            <Star className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            Verified investors only
          </span>
          <span
            className="w-px h-4"
            style={{ backgroundColor: 'var(--divider)' }}
          />
          <span className="flex items-center gap-1.5">
            <Zap className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            120-second sessions
          </span>
          <span
            className="w-px h-4"
            style={{ backgroundColor: 'var(--divider)' }}
          />
          <span className="flex items-center gap-1.5">
            <Shield className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            Mandatory reviews
          </span>
        </div>
      </section>

      {/* ── Features ── */}
      <section
        className="border-t py-20 px-6"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="max-w-5xl mx-auto">
          <h2
            className="text-3xl font-bold text-center mb-12"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
          >
            Built different, on purpose
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
      <section className="py-20 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <h2
            className="text-4xl font-extrabold mb-4"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
          >
            Ready to pitch?
          </h2>
          <p
            className="text-base mb-8"
            style={{ color: 'var(--text-secondary)' }}
          >
            Build your profile, get matched, and go live — all in under 10 minutes.
          </p>
          <Link
            href="/register"
            className="btn-primary text-base px-8 py-3 rounded-lg inline-flex items-center gap-2"
          >
            Create your account <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer
        className="border-t py-8 px-6 text-center text-sm"
        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        © {new Date().getFullYear()} StarTalk. All rights reserved.
      </footer>
    </div>
  );
}
