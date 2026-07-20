'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { MessageCircle, ChevronRight, Users, Search, X, TrendingUp, Handshake } from 'lucide-react';

function SectionLabel({ label, count }) {
  return (
    <div className="flex items-center gap-2 px-1 mb-2 mt-5 first:mt-0">
      <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>{label}</p>
      {count > 0 && (
        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>{count}</span>
      )}
    </div>
  );
}

function ConvRow({ name, sub, unread, photo, icon, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full card card-hover text-left flex items-center gap-4 py-4 px-5"
    >
      <div
        className="avatar w-11 h-11 text-sm font-bold flex items-center justify-center flex-shrink-0 overflow-hidden"
        style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
      >
        {icon
          ? icon
          : photo
          ? <img src={photo} alt={name} className="w-full h-full object-cover" />
          : name?.[0]?.toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
          {name}
        </p>
        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
          {sub || 'Tap to open conversation'}
        </p>
      </div>
      {unread > 0 && (
        <span
          className="w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
      <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
    </button>
  );
}

function EmptyState({ role }) {
  return (
    <div className="flex flex-col items-center py-16 px-6 text-center">
      {/* Illustrated stack of chat bubbles */}
      <div className="relative w-24 h-20 mb-6">
        {/* Back bubble */}
        <div className="absolute bottom-0 left-0 w-16 h-10 rounded-2xl rounded-bl-sm"
          style={{ backgroundColor: 'var(--border)', opacity: 0.5 }} />
        {/* Middle bubble */}
        <div className="absolute bottom-3 left-5 w-16 h-10 rounded-2xl rounded-bl-sm"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }} />
        {/* Front bubble */}
        <div className="absolute bottom-6 left-8 w-16 h-10 rounded-2xl rounded-bl-sm flex items-center justify-center"
          style={{ backgroundColor: 'var(--primary)', opacity: 0.9 }}>
          <MessageCircle className="w-5 h-5 text-white" />
        </div>
      </div>

      <h3 className="text-base font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
        No conversations yet
      </h3>
      <p className="text-sm mb-6 max-w-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {role === 'newbie'
          ? 'Send a connection request to an investor or founder to start chatting.'
          : 'Matches and connection requests will appear here once accepted.'}
      </p>

      {/* How it works mini-steps */}
      <div className="w-full max-w-xs space-y-2.5">
        {(role === 'newbie'
          ? [
              { icon: Search,    label: 'Discover investors & founders on your dashboard' },
              { icon: Handshake, label: 'Send a connection request' },
              { icon: MessageCircle, label: 'Chat once they accept' },
            ]
          : [
              { icon: TrendingUp,    label: role === 'startup' ? 'Get matched with an investor' : 'Express interest in a founder' },
              { icon: Handshake,     label: 'Both sides confirm the match' },
              { icon: MessageCircle, label: 'Chat and schedule a pitch session' },
            ]
        ).map(({ icon: Icon, label }, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl text-left"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--primary-100)' }}>
              <Icon className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [matches, setMatches] = useState([]);
  const [directConvs, setDirectConvs] = useState([]);
  const [groups, setGroups] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    api.get('/direct').then((r) => setDirectConvs(r.data)).catch(() => {});
    api.get('/community/groups/list').then((r) => setGroups(r.data)).catch(() => {});
    if (user.role !== 'newbie') {
      api.get('/matches')
        .then((r) => setMatches(r.data.filter((m) => m.status === 'accepted')))
        .catch(() => toast.error('Failed to load conversations'));
    }
  }, [user]);

  if (loading || !user) return null;

  const q = search.toLowerCase();
  const filteredDirect = directConvs.filter(c => !q || c.partner_name?.toLowerCase().includes(q));
  const filteredGroups = groups.filter(g => !q || g.name?.toLowerCase().includes(q));
  const filteredMatches = matches.filter(m => {
    const name = user.role === 'startup' ? m.investor_name : m.startup_name;
    return !q || name?.toLowerCase().includes(q);
  });

  const totalUnread = directConvs.reduce((s, c) => s + (c.unread_count || 0), 0);
  const isEmpty = matches.length === 0 && directConvs.length === 0 && groups.length === 0;
  const noResults = search && filteredDirect.length === 0 && filteredGroups.length === 0 && filteredMatches.length === 0;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <h1 className="text-2xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Messages
          </h1>
          {totalUnread > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--primary)' }}>
              {totalUnread} new
            </span>
          )}
        </div>

        {/* Search bar — only shown when there's something to search */}
        {!isEmpty && (
          <div className="relative mb-5">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input
              className="w-full rounded-2xl text-sm pl-11 pr-10 py-3 outline-none transition-all"
              style={{
                backgroundColor: 'var(--surface)',
                border: `1.5px solid ${search ? 'var(--primary)' : 'var(--border)'}`,
                color: 'var(--text-primary)',
                fontFamily: "'DM Sans', sans-serif",
              }}
              placeholder="Search conversations…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--border)', color: 'var(--text-muted)' }}>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {isEmpty ? (
          <EmptyState role={user.role} />
        ) : noResults ? (
          <div className="text-center py-16">
            <Search className="w-8 h-8 mx-auto mb-3 opacity-25" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No conversations match "{search}"</p>
          </div>
        ) : (
          <div>
            {/* Direct conversations */}
            {filteredDirect.length > 0 && (
              <div>
                <SectionLabel label="Direct" count={filteredDirect.length} />
                <div className="space-y-2 mb-1">
                  {filteredDirect.map((c) => (
                    <ConvRow
                      key={`d-${c.id}`}
                      name={c.partner_name}
                      sub={c.last_message || `${c.partner_role} · Connection`}
                      unread={c.unread_count}
                      photo={c.partner_photo}
                      onClick={() => router.push(`/messages/direct/${c.id}`)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Group chats */}
            {filteredGroups.length > 0 && (
              <div>
                <SectionLabel label="Groups" count={filteredGroups.length} />
                <div className="space-y-2 mb-1">
                  {filteredGroups.map((g) => (
                    <ConvRow
                      key={`g-${g.id}`}
                      name={g.name}
                      sub={g.last_message || `${g.member_count} member${g.member_count !== 1 ? 's' : ''} · Group`}
                      unread={0}
                      photo={null}
                      icon={<Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />}
                      onClick={() => router.push(`/community/group/${g.id}`)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Match-based conversations */}
            {filteredMatches.length > 0 && (
              <div>
                <SectionLabel label="Matches" count={filteredMatches.length} />
                <div className="space-y-2 mb-1">
                  {filteredMatches.map((m) => {
                    const name = user.role === 'startup' ? m.investor_name : m.startup_name;
                    const sub  = user.role === 'startup' ? m.firm : m.industry;
                    return (
                      <ConvRow
                        key={`m-${m.id}`}
                        name={name}
                        sub={sub}
                        unread={0}
                        onClick={() => router.push(`/messages/${m.id}`)}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
