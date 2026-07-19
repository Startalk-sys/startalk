'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import MatchCard from '@/components/MatchCard';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { GitMerge } from 'lucide-react';
import Reveal from '@/components/Reveal';

const tabs = ['all', 'pending', 'accepted', 'rejected'];

export default function MatchesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [matches, setMatches] = useState([]);
  const [tab, setTab] = useState('all');
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    api.get('/matches')
      .then((r) => setMatches(r.data))
      .catch(() => toast.error('Failed to load matches'))
      .finally(() => setFetching(false));
  }, [user]);

  const updateStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/matches/${id}`, { status });
      setMatches((prev) => prev.map((m) => (m.id === id ? { ...m, ...data } : m)));
      toast.success(status === 'accepted' ? 'Match accepted!' : 'Match declined.');
    } catch {
      toast.error('Failed to update match');
    }
  };

  const filtered = tab === 'all' ? matches : matches.filter((m) => m.status === tab);

  if (loading || !user) return null;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-feed mx-auto px-4 py-6">

        <h1
          className="text-2xl font-bold mb-5"
          style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
        >
          Matches
        </h1>

        {/* Tabs */}
        <div
          className="flex gap-1 p-1 rounded-xl mb-6 w-fit"
          style={{ backgroundColor: 'var(--surface)' }}
        >
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                backgroundColor: tab === t ? 'var(--primary)' : 'transparent',
                color: tab === t ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {fetching ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-40 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <GitMerge
              className="w-10 h-10 mx-auto mb-3 opacity-30"
              style={{ color: 'var(--text-muted)' }}
            />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No {tab === 'all' ? '' : tab} matches yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((m, i) => (
              <Reveal key={m.id} direction="up" delay={i * 60}>
                <MatchCard
                  match={m}
                  role={user.role}
                  onAccept={(id) => updateStatus(id, 'accepted')}
                  onReject={(id) => updateStatus(id, 'rejected')}
                  onMessage={(id) => router.push(`/messages/${id}`)}
                />
              </Reveal>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
