'use client';
import { useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ backgroundColor: 'var(--bg)' }}>
      <div className="w-full max-w-sm">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm mb-8"
          style={{ color: 'var(--text-muted)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to login
        </Link>

        {sent ? (
          <div className="text-center">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ backgroundColor: 'var(--primary-100)' }}>
              <CheckCircle className="w-7 h-7" style={{ color: 'var(--primary)' }} />
            </div>
            <h1 className="text-xl font-bold mb-2"
              style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
              Check your email
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              If an account exists for <b>{email}</b>, you'll receive a reset link shortly.
            </p>
            <Link href="/login"
              className="btn-primary block mt-6 py-2.5 rounded-xl text-sm font-semibold text-center">
              Back to login
            </Link>
          </div>
        ) : (
          <>
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-6"
              style={{ backgroundColor: 'var(--primary-100)' }}>
              <Mail className="w-7 h-7" style={{ color: 'var(--primary)' }} />
            </div>
            <h1 className="text-2xl font-bold mb-1"
              style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
              Forgot password?
            </h1>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
              Enter your email and we'll send you a reset link.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                className="input w-full rounded-xl"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
                style={{ backgroundColor: 'var(--surface)' }}
              />
              {error && <p className="text-sm" style={{ color: '#ef4444' }}>{error}</p>}
              <button type="submit" disabled={loading || !email}
                className="btn-primary w-full py-2.5 rounded-xl text-sm font-semibold">
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
