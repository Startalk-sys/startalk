'use client';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { Lightbulb, CheckCircle, ArrowLeft } from 'lucide-react';

const steps = [
  { n: 1, title: 'Explore the Community', desc: 'Join the Startup community and learn from founders who are actively pitching. See what makes a compelling pitch.' },
  { n: 2, title: 'Develop Your Idea', desc: 'Use the community resources, connect with experienced founders, and refine your startup concept before going live.' },
  { n: 3, title: 'Upgrade to Founder', desc: 'When your idea is ready, upgrade your account to a Founder profile and start pitching investors in live 120-second sessions.' },
];

export default function BecomeFounderPage() {
  const router = useRouter();

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">

        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-1.5 text-sm mb-6 btn-ghost px-2 py-1 rounded-lg"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
          style={{ backgroundColor: 'var(--primary-100)' }}
        >
          <Lightbulb className="w-8 h-8" style={{ color: 'var(--primary)' }} />
        </div>

        <h1 className="text-3xl font-extrabold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
          Build a Startup
        </h1>
        <p className="text-base mb-8 leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
          StarTalk founders pitch directly to verified investors in live 120-second sessions — no cold emails, no pitch decks.
          Here's your roadmap from idea to funded.
        </p>

        <div className="space-y-4 mb-10">
          {steps.map(({ n, title, desc }) => (
            <div key={n} className="card p-5 flex items-start gap-4">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                style={{ backgroundColor: 'var(--primary)', color: '#fff', fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {n}
              </div>
              <div>
                <p className="font-bold text-sm mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                  {title}
                </p>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="card p-5 mb-6" style={{ border: '1.5px solid var(--primary-100)', backgroundColor: 'var(--primary-50)' }}>
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'var(--primary)' }} />
            <div>
              <p className="text-sm font-bold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                Ready to launch?
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Email our team with a one-line description of your startup to request a Founder account upgrade. We'll get back to you within 24 hours.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href="mailto:talkstar451@gmail.com?subject=Founder%20Upgrade%20Request"
            className="btn-primary px-6 py-3 rounded-lg text-center"
          >
            Apply via Email →
          </a>
          <button onClick={() => router.push('/community')} className="btn-secondary px-6 py-3 rounded-lg">
            Start in the Startup Community
          </button>
        </div>
      </main>
    </div>
  );
}
