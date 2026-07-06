'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Rocket } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [form, setForm] = useState({
    email: '',
    password: '',
    role: searchParams.get('role') || 'startup',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data.user, data.token);
      toast.success('Account created! Complete your profile.');
      router.push('/profile');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <Rocket className="w-5 h-5 text-white" />
          </div>
          <span
            className="text-2xl font-extrabold"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}
          >
            StarTalk
          </span>
        </div>

        <div className="card p-7">
          <h1
            className="text-2xl font-bold mb-1"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
          >
            Create your account
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
            Join StarTalk and start connecting
          </p>

          {/* Role selector */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl mb-2"
            style={{ backgroundColor: 'var(--surface)' }}>
            {[
              { value: 'startup',  label: 'Founder' },
              { value: 'investor', label: 'Investor' },
              { value: 'newbie',   label: 'Newbie' },
            ].map(({ value, label }) => (
              <button key={value} type="button"
                onClick={() => setForm({ ...form, role: value })}
                className="py-2.5 rounded-lg text-sm font-semibold transition-all"
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  backgroundColor: form.role === value ? 'var(--primary)' : 'transparent',
                  color: form.role === value ? '#ffffff' : 'var(--text-secondary)',
                  boxShadow: form.role === value ? 'var(--shadow-btn)' : 'none',
                }}>
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            {form.role === 'newbie' && 'Join as a talent looking to start or join a startup.'}
            {form.role === 'startup' && 'Join as a startup founder raising funds or finding talent.'}
            {form.role === 'investor' && 'Join as an investor discovering startups.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                className="block text-sm font-semibold mb-1.5"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}
              >
                Email
              </label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label
                className="block text-sm font-semibold mb-1.5"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}
              >
                Password
              </label>
              <input
                type="password"
                className="input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                placeholder="Min. 8 characters"
                minLength={8}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 rounded-lg text-sm mt-2"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        </div>

        <p
          className="mt-5 text-center text-sm"
          style={{ color: 'var(--text-secondary)' }}
        >
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold"
            style={{ color: 'var(--primary)' }}
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
