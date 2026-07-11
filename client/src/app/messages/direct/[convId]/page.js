'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Send, ArrowLeft, Video, X } from 'lucide-react';

export default function DirectChatPage() {
  const { convId } = useParams();
  const { user, loading } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhoto, setPartnerPhoto] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [callRoom, setCallRoom] = useState(null);
  const [callLoading, setCallLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    api.get(`/direct/${convId}/messages`)
      .then((r) => setMessages(r.data))
      .catch(() => toast.error('Failed to load messages'));

    // Get partner info from conversations list
    api.get('/direct').then((r) => {
      const conv = r.data.find((c) => c.id === convId);
      if (conv) { setPartnerName(conv.partner_name); setPartnerPhoto(conv.partner_photo || null); }
    }).catch(() => {});
  }, [user, convId]);

  useEffect(() => {
    if (!socket) return;
    const handler = ({ conversation_id, message }) => {
      if (conversation_id !== convId) return;
      setMessages((prev) => {
        if (prev.find((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    };
    socket.on('direct:message', handler);
    return () => socket.off('direct:message', handler);
  }, [socket, convId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const startCall = async () => {
    setCallLoading(true);
    try {
      const { data } = await api.post('/video/instant', { conversation_id: convId });
      setCallRoom(data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start call');
    } finally {
      setCallLoading(false);
    }
  };

  const send = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    try {
      await api.post(`/direct/${convId}/messages`, { content: input.trim() });
      setInput('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  if (loading || !user) return null;

  return (
    <div className="page-shell flex flex-col" style={{ minHeight: '100dvh' }}>
      <Navbar />

      {/* ── Call overlay ── */}
      {callRoom && (
        <div className="fixed inset-0 z-[300] flex flex-col" style={{ backgroundColor: '#000' }}>
          <div className="flex items-center justify-between px-4 py-3" style={{ backgroundColor: 'var(--card)' }}>
            <p className="font-semibold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Call with {partnerName}
            </p>
            <button onClick={() => setCallRoom(null)} className="btn-ghost p-2 rounded-full flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <X className="w-4 h-4" /> End call
            </button>
          </div>
          <iframe
            src={`${callRoom.room_url}?t=${callRoom.token}`}
            allow="camera; microphone; fullscreen; display-capture"
            className="flex-1 w-full border-none"
          />
        </div>
      )}

      {/* Chat header */}
      <div
        className="fixed top-0 md:left-[245px] left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <button onClick={() => router.push('/messages')} className="btn-ghost p-2 rounded-full">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div
          className="avatar w-9 h-9 text-sm font-bold flex items-center justify-center flex-shrink-0 overflow-hidden"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
        >
          {partnerPhoto
            ? <img src={partnerPhoto} alt={partnerName} className="w-full h-full object-cover"/>
            : partnerName?.[0]?.toUpperCase() || '?'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            {partnerName || 'Loading…'}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Direct message</p>
        </div>
        <button
          onClick={startCall}
          disabled={callLoading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 transition-all"
          style={{ backgroundColor: 'var(--primary)', color: '#fff' }}
          title="Start video/voice call"
        >
          {callLoading
            ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <Video className="w-3.5 h-3.5" />}
          Call Now
        </button>
      </div>

      {/* Message list */}
      <main
        className="flex-1 overflow-y-auto px-4 pb-24"
        style={{ paddingTop: '72px' }}
      >
        <div className="max-w-2xl mx-auto py-4 space-y-3">
          {messages.length === 0 && (
            <p className="text-center text-sm py-10" style={{ color: 'var(--text-muted)' }}>
              Say hello! This is the start of your conversation.
            </p>
          )}
          {messages.map((m) => {
            const isMe = m.sender_id === user.id;
            return (
              <div key={m.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                {!isMe && (
                  <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-auto overflow-hidden"
                    style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
                    {m.sender_photo
                      ? <img src={m.sender_photo} alt={m.sender_name} className="w-full h-full object-cover"/>
                      : m.sender_name?.[0]?.toUpperCase() || '?'}
                  </div>
                )}
                <div
                  className="max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                  style={{
                    backgroundColor: isMe ? 'var(--primary)' : 'var(--surface)',
                    color: isMe ? '#fff' : 'var(--text-primary)',
                    borderBottomRightRadius: isMe ? '4px' : undefined,
                    borderBottomLeftRadius: !isMe ? '4px' : undefined,
                  }}
                >
                  {m.content}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Input bar */}
      <form
        onSubmit={send}
        className="fixed bottom-0 md:left-[245px] left-0 right-0 border-t px-4 py-3 flex gap-3 items-center"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <input
          className="input flex-1 rounded-full text-sm"
          placeholder="Type a message…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ backgroundColor: 'var(--surface)' }}
          autoFocus
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
          style={{ backgroundColor: input.trim() ? 'var(--primary)' : 'var(--border)' }}
        >
          <Send className="w-4 h-4 text-white" />
        </button>
      </form>
    </div>
  );
}
