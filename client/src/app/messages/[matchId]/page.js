'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { getSocket } from '@/lib/socket';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Send, ArrowLeft } from 'lucide-react';

export default function ChatPage() {
  const { matchId } = useParams();
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !token) return;

    api.get(`/messages/${matchId}`)
      .then((r) => setMessages(r.data))
      .catch(() => toast.error('Failed to load messages'));

    const socket = getSocket(token);
    socket.connect();
    socket.emit('join_match', matchId);
    socket.on('new_message', (msg) => setMessages((prev) => [...prev, msg]));

    return () => {
      socket.emit('leave_match', matchId);
      socket.off('new_message');
    };
  }, [user, token, matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const socket = getSocket(token);
    socket.emit('send_message', { matchId, content: input.trim() });
    setInput('');
  };

  if (loading || !user) return null;

  return (
    <div className="page-shell flex flex-col" style={{ minHeight: '100dvh' }}>
      <Navbar />

      {/* Chat header */}
      <div
        className="md:ml-0 sticky top-0 z-30 flex items-center gap-3 px-4 py-3 border-b"
        style={{
          backgroundColor: 'var(--card)',
          borderColor: 'var(--border)',
          marginLeft: 0,
        }}
      >
        <button
          onClick={() => router.push('/messages')}
          className="btn-ghost p-1.5 rounded-full"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div
          className="avatar w-8 h-8 text-xs font-bold flex items-center justify-center"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}
        >
          C
        </div>
        <span
          className="font-semibold text-sm"
          style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
        >
          Conversation
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2" style={{ maxHeight: 'calc(100dvh - 180px)' }}>
        {messages.length === 0 && (
          <p className="text-center text-sm py-8" style={{ color: 'var(--text-muted)' }}>
            No messages yet. Say hello!
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className="max-w-[72%] px-4 py-2.5 text-sm"
                style={{
                  backgroundColor: mine ? 'var(--primary)' : 'var(--surface)',
                  color: mine ? '#ffffff' : 'var(--text-primary)',
                  borderRadius: mine
                    ? '20px 20px 4px 20px'   // sharp bottom-right (sender tail)
                    : '20px 20px 20px 4px',  // sharp bottom-left (receiver tail)
                  border: mine ? 'none' : '1px solid var(--border)',
                }}
              >
                <p style={{ fontFamily: "'DM Sans', sans-serif" }}>{m.content}</p>
                <p
                  className="text-[10px] mt-1 text-right"
                  style={{ color: mine ? 'rgba(255,255,255,0.65)' : 'var(--text-muted)' }}
                >
                  {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div
        className="px-4 py-3 border-t"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <form onSubmit={send} className="flex gap-2 items-center">
          <input
            className="input rounded-full flex-1"
            placeholder="Message…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={{ backgroundColor: 'var(--surface)' }}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="btn-primary w-10 h-10 rounded-full p-0 flex items-center justify-center flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
