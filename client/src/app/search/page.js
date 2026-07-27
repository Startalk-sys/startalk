'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { Search, User, FileText, Heart, ArrowLeft } from 'lucide-react';

function timeAgo(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(d).toLocaleDateString();
}

function roleBadge(role) {
  const map = { investor: { label: 'Investor', color: '#059669', bg: '#f0fdf4' }, startup: { label: 'Startup', color: '#2563eb', bg: '#eff6ff' }, newbie: { label: 'Newbie', color: '#d97706', bg: '#fffbeb' } };
  const r = map[role] || { label: role, color: 'var(--text-muted)', bg: 'var(--surface)' };
  return <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: r.bg, color: r.color }}>{r.label}</span>;
}

function SearchContent() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [tab, setTab] = useState('users');
  const [results, setResults] = useState({ users: [], posts: [] });
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!user || !q.trim()) return;
    setSearching(true);
    api.get(`/search?q=${encodeURIComponent(q)}&type=all`)
      .then(r => setResults(r.data))
      .catch(() => {})
      .finally(() => setSearching(false));
  }, [q, user]);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return null;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={() => router.back()} className="btn-ghost p-2 rounded-full">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            <input
              autoFocus
              className="input pl-9 w-full"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search users or posts…"
            />
          </div>
        </div>

        <div className="flex gap-3 mb-5">
          {[
            { key: 'users', label: 'Users', Icon: User, count: results.users.length },
            { key: 'posts', label: 'Posts', Icon: FileText, count: results.posts.length },
          ].map(({ key, label, Icon, count }) => (
            <button key={key} onClick={() => setTab(key)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all"
              style={{
                backgroundColor: tab === key ? 'var(--primary)' : 'var(--surface)',
                color: tab === key ? '#fff' : 'var(--text-secondary)',
                border: `1px solid ${tab === key ? 'var(--primary)' : 'var(--border)'}`,
              }}>
              <Icon className="w-3.5 h-3.5" /> {label} {q && <span className="opacity-70">({count})</span>}
            </button>
          ))}
        </div>

        {searching && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16 rounded-xl" />)}
          </div>
        )}

        {!searching && q && tab === 'users' && (
          results.users.length === 0
            ? <p className="text-sm text-center py-10" style={{ color: 'var(--text-muted)' }}>No users found for "{q}"</p>
            : <div className="space-y-2">
                {results.users.map(u => (
                  <button key={u.id} onClick={() => router.push(`/profile/${u.id}`)}
                    className="w-full text-left rounded-2xl p-3 flex items-center gap-3 transition-colors hover:opacity-90"
                    style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
                    <div className="avatar w-10 h-10 flex items-center justify-center flex-shrink-0 overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', fontWeight: 700 }}>
                      {u.photo_url
                        ? <img src={u.photo_url} alt={u.name} className="w-full h-full object-cover" />
                        : u.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{u.name}</p>
                        {roleBadge(u.role)}
                      </div>
                      {u.detail && <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{u.detail}</p>}
                    </div>
                  </button>
                ))}
              </div>
        )}

        {!searching && q && tab === 'posts' && (
          results.posts.length === 0
            ? <p className="text-sm text-center py-10" style={{ color: 'var(--text-muted)' }}>No posts found for "{q}"</p>
            : <div className="space-y-3">
                {results.posts.map(p => (
                  <div key={p.id} className="card space-y-2 cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => router.push(`/community/${p.community}?tab=posts&highlight=${p.id}`)}>
                    <div className="flex items-center gap-2">
                      <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0 overflow-hidden rounded-full"
                        style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                        {p.author_photo
                          ? <img src={p.author_photo} alt={p.author_name} className="w-full h-full object-cover" />
                          : p.author_name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{p.author_name}</span>
                      <span className="text-[10px] ml-auto" style={{ color: 'var(--text-muted)' }}>{timeAgo(p.created_at)}</span>
                    </div>
                    {p.title && <p className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{p.title}</p>}
                    {p.body && <p className="text-sm line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{p.body}</p>}
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <Heart className="w-3.5 h-3.5" /> {p.likes}
                      </span>
                      <span className="badge badge-info text-[10px]">{p.community}</span>
                      {p.tag && <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>#{p.tag}</span>}
                    </div>
                  </div>
                ))}
              </div>
        )}

        {!q && (
          <div className="flex flex-col items-center py-20 gap-3">
            <Search className="w-10 h-10 opacity-20" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Type to search users and posts</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchContent />
    </Suspense>
  );
}
