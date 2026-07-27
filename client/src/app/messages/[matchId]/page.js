'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { getSocket } from '@/lib/socket';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Send, ArrowLeft, Mic, Square, Play, Pause, X, CornerUpLeft, Image as ImageIcon, Trash2 } from 'lucide-react';
import { compressImage } from '@/lib/compressImage';

const WAVE = [5,10,7,15,9,18,13,7,19,11,5,13,17,9,15,7,11,19,5,13,9,17,7,15];

function VoicePlayer({ src, isMe }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  return (
    <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl" style={{
      backgroundColor: isMe ? 'var(--primary)' : 'var(--surface)',
      border: isMe ? 'none' : '1px solid var(--border)',
      minWidth: '200px', maxWidth: '260px',
    }}>
      <audio ref={audioRef} src={src}
        onTimeUpdate={e => setProgress(e.target.currentTime / (e.target.duration || 1))}
        onLoadedMetadata={e => setDuration(e.target.duration)}
        onEnded={() => { setPlaying(false); setProgress(0); if (audioRef.current) audioRef.current.currentTime = 0; }}
      />
      <button onClick={toggle} className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: isMe ? 'rgba(255,255,255,0.2)' : 'var(--primary-100)' }}>
        {playing
          ? <Pause className="w-3.5 h-3.5" style={{ color: isMe ? '#fff' : 'var(--primary)' }} />
          : <Play  className="w-3.5 h-3.5 ml-0.5" style={{ color: isMe ? '#fff' : 'var(--primary)' }} />}
      </button>
      <div className="flex-1 flex items-center gap-px" style={{ height: '24px' }}>
        {WAVE.map((h, i) => {
          const filled = i / WAVE.length < progress;
          return (
            <div key={i} style={{
              width: '3px', borderRadius: '2px', height: `${h}px`,
              backgroundColor: isMe
                ? (filled ? '#fff' : 'rgba(255,255,255,0.3)')
                : (filled ? 'var(--primary)' : 'var(--border)'),
              transition: 'background-color 0.1s',
            }} />
          );
        })}
      </div>
      <span className="text-[10px] font-semibold flex-shrink-0"
        style={{ color: isMe ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)', fontFamily: "'DM Sans',sans-serif" }}>
        {duration > 0 ? fmt(playing ? audioRef.current?.currentTime || 0 : duration) : '0:00'}
      </span>
    </div>
  );
}

export default function ChatPage() {
  const { matchId } = useParams();
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [voiceState, setVoiceState] = useState('idle'); // idle | recording | preview
  const [voiceTimer, setVoiceTimer] = useState(0);
  const [voiceDataUrl, setVoiceDataUrl] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const touchStartX = useRef(null);
  const touchMsgId = useRef(null);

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
    socket.on('message_deleted', ({ message_id }) => setMessages(prev => prev.filter(m => m.id !== message_id)));

    return () => {
      socket.emit('leave_match', matchId);
      socket.off('new_message');
      socket.off('message_deleted');
    };
  }, [user, token, matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = (e) => {
    e.preventDefault();
    if (!input.trim() && !mediaPreview) return;
    const socket = getSocket(token);
    socket.emit('send_message', {
      matchId,
      content: input.trim() || undefined,
      media_url: mediaPreview || undefined,
      reply_to_id: replyTo?.id || undefined,
    });
    setInput('');
    setMediaPreview(null);
    setReplyTo(null);
  };

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error('File too large (max 20MB)'); return; }
    e.target.value = '';
    try {
      if (file.type.startsWith('image/')) {
        const compressed = await compressImage(file);
        setMediaPreview(compressed);
      } else {
        const reader = new FileReader();
        reader.onload = () => setMediaPreview(reader.result);
        reader.readAsDataURL(file);
      }
    } catch {
      toast.error('Failed to process file');
    }
  };

  const startReply = (m) => {
    setReplyTo({ id: m.id, content: m.content, sender_name: m.sender_id === user.id ? 'You' : 'Them' });
    inputRef.current?.focus();
  };

  const deleteMsg = async (m) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.delete(`/messages/${matchId}/${m.id}`);
      setMessages(prev => prev.filter(x => x.id !== m.id));
    } catch { toast.error('Failed to delete'); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => { setVoiceDataUrl(reader.result); setVoiceState('preview'); };
        reader.readAsDataURL(blob);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setVoiceState('recording');
      setVoiceTimer(0);
      timerRef.current = setInterval(() => setVoiceTimer(t => t + 1), 1000);
    } catch {
      toast.error('Microphone access denied');
    }
  };

  const stopRecording = () => {
    clearInterval(timerRef.current);
    mediaRecorderRef.current?.stop();
  };

  const cancelRecording = () => {
    clearInterval(timerRef.current);
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setVoiceState('idle');
    setVoiceDataUrl(null);
    setVoiceTimer(0);
  };

  const sendVoice = () => {
    if (!voiceDataUrl) return;
    const socket = getSocket(token);
    socket.emit('send_message', { matchId, media_url: voiceDataUrl, reply_to_id: replyTo?.id || undefined });
    setVoiceState('idle');
    setVoiceDataUrl(null);
    setVoiceTimer(0);
    setReplyTo(null);
  };

  const onTouchStart = (e, m) => {
    touchStartX.current = e.touches[0].clientX;
    touchMsgId.current = m.id;
  };
  const onTouchMove = (e, m) => {
    if (touchMsgId.current !== m.id) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    if (dx > 0) {
      e.currentTarget.style.transform = `translateX(${Math.min(dx, 72)}px)`;
      e.currentTarget.style.transition = 'none';
    }
  };
  const onTouchEnd = (e, m) => {
    if (touchMsgId.current !== m.id) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    e.currentTarget.style.transform = '';
    e.currentTarget.style.transition = 'transform 0.2s ease';
    if (dx > 55) startReply(m);
    touchStartX.current = null;
    touchMsgId.current = null;
  };

  if (loading || !user) return null;

  return (
    <div className="page-shell flex flex-col" style={{ minHeight: '100dvh' }}>
      <Navbar />

      {/* Chat header */}
      <div
        className="sticky top-0 z-30 flex items-center gap-3 px-4 py-3 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <button onClick={() => router.push('/messages')} className="btn-ghost p-1.5 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="avatar w-8 h-8 text-xs font-bold flex items-center justify-center"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
          C
        </div>
        <span className="font-semibold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
          Conversation
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-40 space-y-2">
        {messages.length === 0 && (
          <p className="text-center text-sm py-8" style={{ color: 'var(--text-muted)' }}>
            No messages yet. Say hello!
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === user.id;
          const isAudio = m.media_url && /^data:audio/.test(m.media_url);
          return (
            <div
              key={m.id}
              className={`flex gap-2 items-end group ${mine ? 'flex-row-reverse' : ''}`}
              onTouchStart={e => onTouchStart(e, m)}
              onTouchMove={e => onTouchMove(e, m)}
              onTouchEnd={e => onTouchEnd(e, m)}
              style={{ touchAction: 'pan-y' }}
            >
              {/* Reply button */}
              <button
                onClick={() => startReply(m)}
                className={`flex md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1.5 rounded-full flex-shrink-0 opacity-40 active:opacity-100 ${mine ? 'order-last' : ''}`}
                style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
                title="Reply"
              >
                <CornerUpLeft className="w-3.5 h-3.5" />
              </button>
              {mine && (
                <button
                  onClick={() => deleteMsg(m)}
                  className="flex md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1.5 rounded-full flex-shrink-0 opacity-0 active:opacity-100 order-last"
                  style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: '#ef4444' }}
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className={`max-w-[70%] flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                {m.reply_to_content && (
                  <div className="px-3 py-1.5 rounded-xl text-xs mb-1 max-w-full truncate"
                    style={{ backgroundColor: 'var(--surface)', borderLeft: '3px solid var(--primary)', color: 'var(--text-secondary)', opacity: 0.85 }}>
                    <span className="font-semibold" style={{ color: 'var(--primary)' }}>{m.reply_to_sender_name}</span>
                    {' · '}{m.reply_to_content}
                  </div>
                )}
                {isAudio ? (
                  <>
                    <VoicePlayer src={m.media_url} isMe={mine} />
                    <p className="text-[10px] mt-0.5 px-1" style={{ color: 'var(--text-muted)' }}>
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </>
                ) : m.media_url ? (
                  <>
                    <div className="rounded-xl overflow-hidden" style={{ maxWidth: '220px' }}>
                      {m.media_url.startsWith('data:video') || m.media_url.includes('video/')
                        ? <video src={m.media_url} controls className="w-full rounded-xl" style={{ maxHeight: '180px' }} />
                        : <img src={m.media_url} alt="media" className="w-full rounded-xl" style={{ maxHeight: '220px', objectFit: 'cover' }} />}
                    </div>
                    {m.content && (
                      <p className="text-sm mt-1 px-1" style={{ color: mine ? 'var(--text-primary)' : 'var(--text-primary)' }}>{m.content}</p>
                    )}
                    <p className="text-[10px] mt-0.5 px-1" style={{ color: 'var(--text-muted)' }}>
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </>
                ) : (
                  <div
                    className="px-4 py-2.5 text-sm"
                    style={{
                      backgroundColor: mine ? 'var(--primary)' : 'var(--surface)',
                      color: mine ? '#ffffff' : 'var(--text-primary)',
                      borderRadius: mine ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                      border: mine ? 'none' : '1px solid var(--border)',
                    }}
                  >
                    <p style={{ fontFamily: "'DM Sans', sans-serif" }}>{m.content}</p>
                    <p className="text-[10px] mt-1 text-right" style={{ color: mine ? 'rgba(255,255,255,0.65)' : 'var(--text-muted)' }}>
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="fixed bottom-[82px] md:bottom-0 left-0 right-0 px-4 py-3 border-t flex flex-col gap-2" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', zIndex: 40 }}>
        {replyTo && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ backgroundColor: 'var(--surface)', borderLeft: '3px solid var(--primary)' }}>
            <CornerUpLeft className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold" style={{ color: 'var(--primary)' }}>{replyTo.sender_name}</p>
              <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{replyTo.content || '🎤 Voice message'}</p>
            </div>
            <button type="button" onClick={() => setReplyTo(null)} className="p-1 rounded-full flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {voiceState === 'recording' && (
          <div className="flex gap-2 items-center">
            <div className="flex-1 flex items-center gap-3 px-4 py-2 rounded-full"
              style={{ backgroundColor: 'var(--surface)', border: '1.5px solid var(--primary)' }}>
              <span className="w-2 h-2 rounded-full animate-pulse flex-shrink-0" style={{ backgroundColor: '#ef4444' }} />
              <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {Math.floor(voiceTimer / 60)}:{String(voiceTimer % 60).padStart(2, '0')}
              </span>
              <div className="flex-1 flex items-center gap-px" style={{ height: '20px' }}>
                {WAVE.slice(0, 16).map((h, i) => (
                  <div key={i} style={{ width: '3px', borderRadius: '2px', height: `${h}px`,
                    backgroundColor: 'var(--primary)', opacity: 0.4 + (i % 3) * 0.2 }} />
                ))}
              </div>
            </div>
            <button type="button" onClick={cancelRecording}
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
              <X className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            </button>
            <button type="button" onClick={stopRecording}
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: '#ef4444' }}>
              <Square className="w-4 h-4 text-white" fill="white" />
            </button>
          </div>
        )}

        {voiceState === 'preview' && voiceDataUrl && (
          <div className="flex gap-2 items-center">
            <div className="flex-1">
              <VoicePlayer src={voiceDataUrl} isMe={false} />
            </div>
            <button type="button" onClick={cancelRecording}
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
              <X className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            </button>
            <button type="button" onClick={sendVoice}
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--primary)' }}>
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
        )}

        {voiceState === 'idle' && (
          <form onSubmit={send} className="flex flex-col gap-2">
            {mediaPreview && (
              <div className="relative inline-block self-start">
                {mediaPreview.startsWith('data:video')
                  ? <video src={mediaPreview} className="h-16 rounded-lg" />
                  : <img src={mediaPreview} alt="preview" className="h-16 rounded-lg object-cover" />}
                <button type="button" onClick={() => setMediaPreview(null)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: 'var(--primary)' }}>
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            <div className="flex gap-2 items-center">
              <input type="file" ref={fileRef} className="hidden" accept="image/*,video/*" onChange={pickFile} />
              <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost p-2 rounded-full flex-shrink-0">
                <ImageIcon className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
              </button>
              <input
                ref={inputRef}
                className="input rounded-full flex-1"
                placeholder="Message…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                style={{ backgroundColor: 'var(--surface)' }}
              />
              {!input.trim() && !mediaPreview ? (
                <button type="button" onClick={startRecording}
                  className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary)' }}>
                  <Mic className="w-4 h-4 text-white" />
                </button>
              ) : (
                <button type="submit"
                  className="btn-primary w-10 h-10 rounded-full p-0 flex items-center justify-center flex-shrink-0">
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
