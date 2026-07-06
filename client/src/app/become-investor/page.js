'use client';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { TrendingUp, CheckCircle, ArrowLeft } from 'lucide-react';

const steps = [
  { n: 1, title: 'Build Your Network', desc: 'Connect with founders and investors in the community. Learn how deals are made and what investors look for.' },
  { n: 2, title: 'Learn the Craft', desc: 'Attend pitch sessions as an observer, ask questions, and understand what separates funded startups from the rest.' },
  { n: 3, title: 'Upgrade Your Account', desc: 'Once you\'re ready, apply to become a verified Investor. Fill in your investment background and get reviewed by our team.' },
];

export default function BecomeInvestorPage() {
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
          <TrendingUp className="w-8 h-8" style={{ color: 'var(--primary)' }} />
        </div>

        <h1 className="text-3xl font-extrabold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
          Become an Investor
        </h1>
        <p className="text-base mb-8 leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
          StarTalk investors get direct access to vetted founders through 120-second live pitch sessions.
          Here's how to get started on your path to investing.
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
                Ready to apply?
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                To become a verified investor, email our team with a brief background on your investment experience. Verification takes up to 24 hours.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href="mailto:talkstar451@gmail.com?subject=Investor%20Upgrade%20Request"
            className="btn-primary px-6 py-3 rounded-lg text-center"
          >
            Apply via Email →
          </a>
          <button onClick={() => router.push('/community')} className="btn-secondary px-6 py-3 rounded-lg">
            Start in the Investor Community
          </button>
        </div>
      </main>
    </div>
  );
}
