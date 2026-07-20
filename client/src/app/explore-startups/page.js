'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Search, X, User, DollarSign, Star, MessageCircle,
  Heart, CheckCircle2, Rocket, Lightbulb, TrendingUp, Send, Filter,
} from 'lucide-react';

const PHASES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

const PHASE_STYLE = {
  'Idea':            { bg: 'rgba(99,102,241,0.08)',  color: '#6366F1', border: 'rgba(99,102,241,0.2)'  },
  'Building':        { bg: 'rgba(245,158,11,0.08)',  color: '#D97706', border: 'rgba(245,158,11,0.2)'  },
  'Ready to Launch': { bg: 'rgba(34,197,94,0.08)',   color: '#16A34A', border: 'rgba(34,197,94,0.2)'   },
  'Scaling':         { bg: 'rgba(236,72,153,0.08)',  color: '#DB2777', border: 'rgba(236,72,153,0.2)'  },
};

const STYLES = `
@keyframes shimmer { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
.sk { background:linear-gradient(90deg,var(--surface) 25%,var(--border) 50%,var(--surface) 75%); background-size:400px 100%; animation:shimmer 1.4s infinite; }
.startup-card { transition:transform 0.2s cubic-bezier(.34,1.56,.64,1),box-shadow 0.2s ease; }
.startup-card:hover { transform:translateY(-4px); }
`;

function starColor(r) {
  if (r <= 2) return '#EF4444';
  if (r === 3) return '#EAB308';
  return '#22C55E';
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl p-5 flex flex-col gap-3" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
      <div className="flex items-center gap-3">
        <div className="sk w-11 h-11 rounded-xl flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="sk h-3.5 rounded w-2/3" />
          <div className="sk h-2.5 rounded w-1/3" />
        </div>
      </div>
      <div className="sk h-2.5 rounded w-full" />
      <div className="sk h-2.5 rounded w-4/5" />
      <div className="flex gap-2">
        <div className="sk h-6 rounded-lg w-20" />
        <div className="sk h-6 rounded-lg w-16" />
      </div>
      <div className="sk h-8 rounded-full w-full mt-1" />
    </div>
  );
}

function StartupCard({ startup, userRole, onInterest, alreadyInterested, onChat, chatting }) {
  const initial = startup.name?.[0]?.toUpperCase();
  const phase = startup.current_phase;
  const ps = PHASE_STYLE[phase] || PHASE_STYLE['Idea'];
  const score = startup.cumulative_score;

  return (
    <div
      className="startup-card rounded-2xl p-5 flex flex-col gap-3"
      style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.12)'; e.currentTarget.style.borderColor = 'rgba(99,102,241,0.28)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
    >
      {/* Avatar + name */}
      <div className="flex items-center gap-3">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center text-base font-bold flex-shrink-0 overflow-hidden"
          style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.12),rgba(99,102,241,0.06))', color: '#6366F1', border: '1.5px solid rgba(99,102,241,0.18)', fontFamily: "'Space Grotesk',sans-serif" }}
        >
          {startup.photo_url
            ? <img src={startup.photo_url} alt={startup.name} className="w-full h-full object-cover" />
            : (initial || <Rocket className="w-5 h-5" />)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-bold text-sm truncate" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
              {startup.name || 'Unnamed Startup'}
            </h3>
            {startup.verification_status === 'verified' && <VerifiedBadge size="sm" />}
          </div>
          <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{startup.industry || 'Startup'}</p>
        </div>
        {score != null && (
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <Star className="w-3 h-3" style={{ fill: starColor(score <= 40 ? 1 : score <= 60 ? 3 : 5), color: starColor(score <= 40 ? 1 : score <= 60 ? 3 : 5) }} />
            <span className="text-[10px] font-bold" style={{ color: starColor(score <= 40 ? 1 : score <= 60 ? 3 : 5) }}>{score}</span>
          </div>
        )}
      </div>

      {/* Description */}
      <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
        {startup.one_line_description || startup.pitch_summary || 'No description yet.'}
      </p>

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5">
        {phase && (
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold"
            style={{ backgroundColor: ps.bg, color: ps.color, border: `1px solid ${ps.border}` }}>
            {phase}
          </span>
        )}
        {startup.funding_goal && (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold"
            style={{ backgroundColor: 'rgba(212,168,48,0.08)', color: '#C89A20', border: '1px solid rgba(212,168,48,0.18)' }}>
            <DollarSign className="w-2.5 h-2.5" />${Number(startup.funding_goal).toLocaleString()}
          </span>
        )}
        {startup.completeness_score >= 80 && (
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold"
            style={{ backgroundColor: 'rgba(34,197,94,0.08)', color: '#16A34A', border: '1px solid rgba(34,197,94,0.18)' }}>
            Complete profile
          </span>
        )}
      </div>

      {/* Interest status */}
      {alreadyInterested && (
        <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#16A34A' }}>
          <CheckCircle2 className="w-3.5 h-3.5" /> Interest sent
        </div>
      )}

      {/* CTA buttons */}
      <div className="flex gap-2 mt-auto pt-1">
        {userRole === 'investor' && !alreadyInterested && (
          <button
            onClick={() => onInterest(startup.id)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wide transition-all"
            style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d3272)', color: '#fff', boxShadow: '0 4px 12px rgba(30,58,138,0.3)' }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 18px rgba(30,58,138,0.5)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(30,58,138,0.3)'; e.currentTarget.style.transform = 'translateY(0)'; }}
          >
            <Heart className="w-3.5 h-3.5" /> Interest
          </button>
        )}
        <button
          onClick={() => onChat(startup)}
          disabled={chatting}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wide transition-all"
          style={{ background: 'linear-gradient(135deg,#6366F1,#4f46e5)', color: '#fff', boxShadow: '0 4px 12px rgba(99,102,241,0.3)', opacity: chatting ? 0.7 : 1 }}
          onMouseEnter={e => { if (!chatting) { e.currentTarget.style.boxShadow = '0 6px 18px rgba(99,102,241,0.5)'; e.currentTarget.style.transform = 'translateY(-1px)'; } }}
          onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(99,102,241,0.3)'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          {chatting
            ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <MessageCircle className="w-3.5 h-3.5" />}
          Chat
        </button>
      </div>
    </div>
  );
}

export default function ExploreStartupsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [startups, setStartups] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('All');
  const [interested, setInterested] = useState(new Set());
  const [chattingId, setChattingId] = useState(null);
  const scanRef = useRef(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    const endpoint = user.role === 'newbie' ? '/newbies/discover/founders' : '/startups';
    api.get(endpoint)
      .then(r => setStartups(r.data))
      .catch(() => toast.error('Failed to load startups'))
      .finally(() => setFetching(false));
  }, [user]);

  // Subtle scan animation on idle
  useEffect(() => {
    const id = setInterval(() => {
      if (!search) {
        setScanning(true);
        clearTimeout(scanRef.current);
        scanRef.current = setTimeout(() => setScanning(false), 600);
      }
    }, 3000);
    return () => clearInterval(id);
  }, [search]);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setScanning(true);
    clearTimeout(scanRef.current);
    scanRef.current = setTimeout(() => setScanning(false), 600);
  };

  const handleInterest = async (startupId) => {
    if (interested.has(startupId)) return;
    try {
      await api.post('/matches', { startup_id: startupId });
      setInterested(p => new Set([...p, startupId]));
      toast.success('Interest sent!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const handleChat = async (startup) => {
    if (!startup.user_id) return toast.error('Cannot start chat');
    setChattingId(startup.id);
    try {
      const { data } = await api.post('/direct/start', { user_id: startup.user_id });
      router.push(`/messages/direct/${data.conversation_id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to open chat');
    } finally {
      setChattingId(null);
    }
  };

  const filtered = startups.filter(s => {
    const q = search.toLowerCase();
    const matchesSearch = !q ||
      s.name?.toLowerCase().includes(q) ||
      s.industry?.toLowerCase().includes(q) ||
      s.one_line_description?.toLowerCase().includes(q) ||
      s.current_phase?.toLowerCase().includes(q);
    const matchesPhase = phaseFilter === 'All' || s.current_phase === phaseFilter;
    return matchesSearch && matchesPhase;
  });

  if (loading || !user) return null;

  return (
    <div className="page-shell">
      <style>{STYLES}</style>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-7">
          <p className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>
            StarTalk · Discovery
          </p>
          <h1 className="text-3xl font-extrabold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
            Explore Startups
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans',sans-serif" }}>
            Browse vetted founders actively seeking investment. Search by name, industry, or stage.
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search
            className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors ${scanning ? 'text-primary' : ''}`}
            style={{ color: scanning ? 'var(--primary)' : 'var(--text-muted)', transition: 'color 0.2s' }}
          />
          <input
            className="w-full rounded-2xl text-sm pl-11 pr-10 py-3.5 outline-none transition-all"
            style={{
              backgroundColor: 'var(--surface)',
              border: `1.5px solid ${search || scanning ? 'var(--primary)' : 'var(--border)'}`,
              color: 'var(--text-primary)',
              fontFamily: "'DM Sans',sans-serif",
              boxShadow: scanning || search ? '0 0 0 3px var(--primary-50)' : 'none',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
            placeholder="Search by name, industry, or stage…"
            value={search}
            onChange={handleSearch}
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'var(--border)', color: 'var(--text-muted)' }}>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Phase filter pills */}
        <div className="flex items-center gap-2 flex-wrap mb-6">
          <Filter className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
          {['All', ...PHASES].map(p => {
            const active = phaseFilter === p;
            const ps = PHASE_STYLE[p];
            return (
              <button key={p} onClick={() => setPhaseFilter(p)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  backgroundColor: active ? (ps ? ps.bg : 'var(--primary)') : 'var(--surface)',
                  color: active ? (ps ? ps.color : '#fff') : 'var(--text-secondary)',
                  border: active ? `1.5px solid ${ps ? ps.border : 'var(--primary)'}` : '1.5px solid var(--border)',
                }}>
                {p}
              </button>
            );
          })}
          {/* Result count */}
          {!fetching && (
            <span className="ml-auto text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              {filtered.length} startup{filtered.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Grid */}
        {fetching ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 gap-3">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'var(--surface)' }}>
              <Rocket className="w-6 h-6" style={{ color: 'var(--text-muted)' }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {search || phaseFilter !== 'All' ? 'No startups match your filters' : 'No startups yet'}
            </p>
            {(search || phaseFilter !== 'All') && (
              <button onClick={() => { setSearch(''); setPhaseFilter('All'); }}
                className="text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(startup => (
              <StartupCard
                key={startup.id}
                startup={startup}
                userRole={user.role}
                onInterest={handleInterest}
                alreadyInterested={interested.has(startup.id)}
                onChat={handleChat}
                chatting={chattingId === startup.id}
              />
            ))}
          </div>
        )}

      </main>
    </div>
  );
}
