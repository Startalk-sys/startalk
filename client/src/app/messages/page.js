'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { MessageCircle, ChevronRight, Users, Send, CheckCheck, Video, Star } from 'lucide-react';

const MOCK_MESSAGES = [
  { from: 'them', initials: 'VK', color: '#D4A830', text: 'Loved your pitch! The FinTech angle is exactly what I\'ve been looking for.', time: '2:14 PM' },
  { from: 'me', text: 'Thank you! I\'d love to discuss the term sheet whenever you\'re ready.', time: '2:16 PM' },
  { from: 'them', initials: 'VK', color: '#D4A830', text: 'Let\'s schedule a follow-up call. Are you free Thursday?', time: '2:19 PM' },
];

function MessagesMockup() {
  return (
    <div className="hidden lg:flex flex-col h-full"
      style={{ background: 'linear-gradient(160deg,#0E1E48 0%,#080F22 100%)', borderLeft: '1px solid rgba(59,111,245,0.15)' }}>

      {/* Header */}
      <div className="px-8 pt-10 pb-5 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <p className="text-[10px] font-bold uppercase tracking-widest mb-4" style={{ color: '#3B6FF5' }}>Live Conversation</p>
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white" style={{ backgroundColor: '#D4A830', fontFamily: "'Space Grotesk',sans-serif" }}>VK</div>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 bg-green-500" style={{ borderColor: '#0E1E48' }} />
          </div>
          <div>
            <p className="text-sm font-bold text-white" style={{ fontFamily: "'Space Grotesk',sans-serif" }}>Vikram K.</p>
            <p className="text-[10px]" style={{ color: 'rgba(216,226,248,0.45)' }}>Verified Investor · Online</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold"
            style={{ backgroundColor: 'rgba(34,197,94,0.12)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.2)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />Match
          </div>
        </div>

        {/* Session invite banner */}
        <div className="mt-4 flex items-center gap-3 px-3 py-2.5 rounded-xl"
          style={{ backgroundColor: 'rgba(59,111,245,0.12)', border: '1px solid rgba(59,111,245,0.25)' }}>
          <Video className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#6090FF' }} />
          <p className="text-[11px] flex-1" style={{ color: 'rgba(216,226,248,0.7)' }}>Vikram invited you to a 120-second pitch session</p>
          <button className="text-[10px] font-bold px-2.5 py-1 rounded-lg flex-shrink-0"
            style={{ backgroundColor: '#3B6FF5', color: '#fff' }}>Join</button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 px-8 py-6 flex flex-col gap-4 overflow-hidden">
        {MOCK_MESSAGES.map((msg, i) => (
          <div key={i} className={`flex items-end gap-2.5 ${msg.from === 'me' ? 'flex-row-reverse' : ''}`}>
            {msg.from === 'them' && (
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                style={{ backgroundColor: msg.color, fontFamily: "'Space Grotesk',sans-serif" }}>{msg.initials}</div>
            )}
            <div className={`max-w-[76%] px-4 py-2.5 rounded-2xl ${msg.from === 'me' ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
              style={msg.from === 'me'
                ? { backgroundColor: '#3B6FF5' }
                : { backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <p className="text-xs text-white leading-relaxed">{msg.text}</p>
              <div className="flex items-center gap-1 mt-1 justify-end">
                <p className="text-[9px]" style={{ color: 'rgba(255,255,255,0.4)' }}>{msg.time}</p>
                {msg.from === 'me' && <CheckCheck className="w-3 h-3" style={{ color: '#6090FF' }} />}
              </div>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        <div className="flex items-end gap-2.5">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
            style={{ backgroundColor: '#D4A830', fontFamily: "'Space Grotesk',sans-serif" }}>VK</div>
          <div className="px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1.5"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
            {[0, 150, 300].map((delay) => (
              <span key={delay} className="w-1.5 h-1.5 rounded-full animate-bounce"
                style={{ backgroundColor: 'rgba(255,255,255,0.45)', animationDelay: `${delay}ms` }} />
            ))}
          </div>
        </div>
      </div>

      {/* Star rating nudge */}
      <div className="mx-8 mb-4 flex items-center gap-2 px-3 py-2 rounded-xl"
        style={{ backgroundColor: 'rgba(212,168,48,0.08)', border: '1px solid rgba(212,168,48,0.18)' }}>
        <Star className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#D4A830', fill: '#D4A830' }} />
        <p className="text-[10px]" style={{ color: 'rgba(216,226,248,0.55)' }}>Rate your pitch session with Vikram to unlock your score.</p>
      </div>

      {/* Compose bar */}
      <div className="px-8 pb-10 flex-shrink-0">
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl"
          style={{ backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}>
          <p className="text-xs flex-1" style={{ color: 'rgba(255,255,255,0.25)', fontFamily: "'DM Sans',sans-serif" }}>Type a message…</p>
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: '#3B6FF5' }}>
            <Send className="w-3.5 h-3.5 text-white" />
          </div>
        </div>
      </div>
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
      <div className="min-h-[calc(100vh-64px)] flex">

        {/* Left: conversation list */}
        <main className="flex-1 lg:max-w-[520px] px-4 py-6 overflow-y-auto">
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

        {/* Right: mockup chat panel */}
        <div className="hidden lg:block flex-1">
          <MessagesMockup />
        </div>

      </div>
    </div>
  );
}
