'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams?.get('token');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) setError('Invalid reset link. Please request a new one.');
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ backgroundColor: 'var(--bg)' }}>
      <div className="w-full max-w-sm">
        {done ? (
          <div className="text-center">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ backgroundColor: 'var(--primary-100)' }}>
              <CheckCircle className="w-7 h-7" style={{ color: 'var(--primary)' }} />
            </div>
            <h1 className="text-xl font-bold mb-2"
              style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
              Password reset!
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Redirecting you to login…
            </p>
          </div>
        ) : (
          <>
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-6"
              style={{ backgroundColor: 'var(--primary-100)' }}>
              <Lock className="w-7 h-7" style={{ color: 'var(--primary)' }} />
            </div>
            <h1 className="text-2xl font-bold mb-1"
              style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
              Set new password
            </h1>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
              Choose a strong password — at least 8 characters.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input w-full rounded-xl pr-10"
                  placeholder="New password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoFocus
                  style={{ backgroundColor: 'var(--surface)' }}
                />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 btn-ghost p-1 rounded">
                  {showPw ? <EyeOff className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                           : <Eye    className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
                </button>
              </div>
              <input
                type={showPw ? 'text' : 'password'}
                className="input w-full rounded-xl"
                placeholder="Confirm password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
                style={{ backgroundColor: 'var(--surface)' }}
              />
              {error && <p className="text-sm" style={{ color: '#ef4444' }}>{error}</p>}
              <button type="submit" disabled={loading || !token}
                className="btn-primary w-full py-2.5 rounded-xl text-sm font-semibold">
                {loading ? 'Saving…' : 'Reset password'}
              </button>
            </form>

            <p className="text-center text-sm mt-4" style={{ color: 'var(--text-muted)' }}>
              <Link href="/forgot-password" style={{ color: 'var(--primary)' }}>
                Request a new link
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
