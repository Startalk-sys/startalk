'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { MessageCircle, ChevronRight, Users } from 'lucide-react';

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
          ? <img src={photo} alt={name} className="w-full h-full object-cover"/>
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

export default function MessagesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [matches, setMatches] = useState([]);
  const [directConvs, setDirectConvs] = useState([]);
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    // All roles: load direct conversations and groups
    api.get('/direct').then((r) => setDirectConvs(r.data)).catch(() => {});
    api.get('/community/groups/list').then((r) => setGroups(r.data)).catch(() => {});
    // Non-newbies: also load match-based conversations
    if (user.role !== 'newbie') {
      api.get('/matches')
        .then((r) => setMatches(r.data.filter((m) => m.status === 'accepted')))
        .catch(() => toast.error('Failed to load conversations'));
    }
  }, [user]);

  if (loading || !user) return null;

  const isEmpty = matches.length === 0 && directConvs.length === 0 && groups.length === 0;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-5" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
          Messages
        </h1>

        {isEmpty ? (
          <div className="text-center py-20">
            <MessageCircle className="w-10 h-10 mx-auto mb-3 opacity-30" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              No active conversations yet.
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {user.role === 'newbie'
                ? 'Send a connection request to an investor or founder to start chatting.'
                : 'Accept a match to start chatting.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Direct conversations (newbie connections) */}
            {directConvs.map((c) => (
              <ConvRow
                key={`d-${c.id}`}
                name={c.partner_name}
                sub={c.last_message || `${c.partner_role} · Connection`}
                unread={c.unread_count}
                photo={c.partner_photo}
                onClick={() => router.push(`/messages/direct/${c.id}`)}
              />
            ))}
            {/* Group chats */}
            {groups.map((g) => (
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
            {/* Match-based conversations */}
            {matches.map((m) => {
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
        )}
      </main>
    </div>
  );
}
