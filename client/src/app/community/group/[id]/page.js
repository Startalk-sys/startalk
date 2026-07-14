'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Send, Image as ImageIcon, UserPlus, X, Users } from 'lucide-react';

function timeAgo(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return new Date(d).toLocaleDateString();
}

function ChatBubble({ msg, isMe }) {
  return (
    <div className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
      {!isMe && (
        <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-auto overflow-hidden"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
          {msg.sender_photo
            ? <img src={msg.sender_photo} className="w-full h-full object-cover" alt={msg.sender_name} />
            : msg.sender_name?.[0]?.toUpperCase() || '?'}
        </div>
      )}
      <div className="max-w-[72%]">
        {!isMe && (
          <p className="text-[10px] mb-0.5 ml-1" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
            {msg.sender_name} · {timeAgo(msg.created_at)}
          </p>
        )}
        {msg.media_url && (
          <div className="mb-1 rounded-xl overflow-hidden max-w-[220px]">
            {msg.media_url.startsWith('data:video') || msg.media_url.includes('video')
              ? <video src={msg.media_url} controls className="w-full rounded-xl" style={{ maxHeight: '180px' }} />
              : <img src={msg.media_url} alt="media" className="w-full rounded-xl" style={{ maxHeight: '220px', objectFit: 'cover' }} />}
          </div>
        )}
        {msg.content && (
          <div className="px-3 py-2 rounded-2xl text-sm leading-relaxed"
            style={{
              backgroundColor: isMe ? 'var(--primary)' : 'var(--surface)',
              color: isMe ? '#fff' : 'var(--text-primary)',
              borderBottomRightRadius: isMe ? '4px' : undefined,
              borderBottomLeftRadius: !isMe ? '4px' : undefined,
            }}>
            {msg.content}
          </div>
        )}
        {isMe && (
          <p className="text-[10px] mt-0.5 text-right mr-1" style={{ color: 'var(--text-muted)' }}>
            {timeAgo(msg.created_at)}
          </p>
        )}
      </div>
    </div>
  );
}

function ChatInput({ onSend }) {
  const [text, setText] = useState('');
  const [media, setMedia] = useState(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef(null);

  const pickFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('File too large (max 10MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => setMedia(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSend = async () => {
    if (!text.trim() && !media) return;
    setSending(true);
    try {
      await onSend(text.trim(), media);
      setText('');
      setMedia(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex-shrink-0 border-t px-4 py-3" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
      {media && (
        <div className="mb-2 relative inline-block">
          {media.startsWith('data:video')
            ? <video src={media} className="h-16 rounded-lg" />
            : <img src={media} alt="preview" className="h-16 rounded-lg object-cover" />}
          <button onClick={() => setMedia(null)}
            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
            style={{ backgroundColor: 'var(--primary)' }}>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <input type="file" ref={fileRef} className="hidden" accept="image/*,video/*" onChange={pickFile} />
        <button onClick={() => fileRef.current?.click()} className="btn-ghost p-2 rounded-full flex-shrink-0">
          <ImageIcon className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
        </button>
        <input
          className="input flex-1 rounded-full text-sm"
          placeholder="Message group…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          style={{ backgroundColor: 'var(--surface)' }}
        />
        <button
          onClick={handleSend}
          disabled={sending || (!text.trim() && !media)}
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
          style={{ backgroundColor: (text.trim() || media) ? 'var(--primary)' : 'var(--border)' }}
        >
          <Send className="w-4 h-4 text-white" />
        </button>
      </div>
    </div>
  );
}

export default function GroupChatPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();

  const [group, setGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [showMembers, setShowMembers] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !id) return;
    Promise.all([
      api.get(`/community/groups/${id}`),
      api.get(`/community/groups/${id}/chat`),
    ]).then(([gR, mR]) => {
      setGroup(gR.data);
      setMessages(mR.data);
    }).catch((err) => {
      if (err.response?.status === 404 || err.response?.status === 403) {
        toast.error('Group not found or you are not a member');
        router.push('/messages');
      }
    }).finally(() => setPageLoading(false));
  }, [user, id]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('group:join_room', { group_id: id });
    const handler = ({ group_id, message }) => {
      if (group_id === id) setMessages((p) => [...p, message]);
    };
    socket.on('community:message', handler);
    return () => socket.off('community:message', handler);
  }, [socket, id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (content, media_url) => {
    await api.post(`/community/groups/${id}/chat`, { content, media_url });
  };

  if (loading || pageLoading || !user) return null;
  if (!group) return null;

  return (
    <div className="page-shell flex flex-col" style={{ minHeight: '100dvh' }}>
      <Navbar />

      {/* Header */}
      <div
        className="fixed top-0 md:left-[245px] left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <button onClick={() => router.push('/messages')} className="btn-ghost p-2 rounded-full">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="avatar w-9 h-9 flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: 'var(--primary-100)' }}>
          <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            {group.name}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {group.members?.length || 0} members
          </p>
        </div>
        <button
          onClick={() => setShowMembers((v) => !v)}
          className="btn-ghost p-2 rounded-full"
          title="Members"
        >
          <Users className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>

      {/* Members slide-in */}
      {showMembers && (
        <div
          className="fixed top-0 right-0 bottom-0 z-50 w-64 border-l shadow-modal overflow-y-auto"
          style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', paddingTop: '60px' }}
        >
          <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <p className="font-semibold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Members
            </p>
            <button onClick={() => setShowMembers(false)} className="btn-ghost p-1 rounded-full">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3 space-y-2">
            {(group.members || []).map((m) => (
              <div key={m.user_id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
                <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
                  {m.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{m.name || 'Unknown'}</p>
                  {m.role === 'admin' && <p className="text-[10px]" style={{ color: 'var(--primary)' }}>Admin</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <main className="flex-1 overflow-y-auto px-4 space-y-3 pb-24" style={{ paddingTop: '72px' }}>
        <div className="max-w-2xl mx-auto py-4 space-y-3">
          {messages.length === 0 && (
            <p className="text-center text-sm py-10" style={{ color: 'var(--text-muted)' }}>
              No messages yet — say hello!
            </p>
          )}
          {messages.map((m) => (
            <ChatBubble key={m.id} msg={m} isMe={m.sender_id === user.id} />
          ))}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Input */}
      <div className="fixed bottom-0 md:left-[245px] left-0 right-0">
        <ChatInput onSend={handleSend} />
      </div>
    </div>
  );
}
