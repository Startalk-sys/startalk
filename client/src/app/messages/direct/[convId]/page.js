'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Send, ArrowLeft, Video, X, Image as ImageIcon, Phone, CornerUpLeft, Mic, Square, Play, Pause, Trash2 } from 'lucide-react';
import UserProfilePeek from '@/components/UserProfilePeek';
import MediaLightbox from '@/components/MediaLightbox';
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

function timeAgo(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return new Date(d).toLocaleDateString();
}

export default function DirectChatPage() {
  const { convId } = useParams();
  const { user, loading } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhoto, setPartnerPhoto] = useState(null);
  const [partnerId, setPartnerId] = useState(null);
  const [partnerRole, setPartnerRole] = useState(null);
  const [peekProfile, setPeekProfile] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [callRoom, setCallRoom] = useState(null);
  const [callLoading, setCallLoading] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [voiceState, setVoiceState] = useState('idle'); // idle | recording | preview
  const [voiceTimer, setVoiceTimer] = useState(0);
  const [voiceDataUrl, setVoiceDataUrl] = useState(null);
  const fileRef = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const touchStartX = useRef(null);
  const touchMsgId = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    api.get(`/direct/${convId}/messages`)
      .then((r) => setMessages(r.data))
      .catch(() => toast.error('Failed to load messages'));

    api.get('/direct').then((r) => {
      const conv = r.data.find((c) => c.id === convId);
      if (conv) {
        setPartnerName(conv.partner_name);
        setPartnerPhoto(conv.partner_photo || null);
        setPartnerId(conv.partner_id || null);
        setPartnerRole(conv.partner_role || null);
      }
    }).catch(() => {});
  }, [user, convId]);

  useEffect(() => {
    if (!socket) return;

    const msgHandler = ({ conversation_id, message }) => {
      if (conversation_id !== convId) return;
      setMessages((prev) => {
        if (prev.find((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    };

    const callHandler = (data) => {
      setIncomingCall(data);
    };

    const delHandler = ({ message_id }) => setMessages(prev => prev.filter(m => m.id !== message_id));
    socket.on('direct:message', msgHandler);
    socket.on('instant_call:incoming', callHandler);
    socket.on('direct:message_deleted', delHandler);
    return () => {
      socket.off('direct:message', msgHandler);
      socket.off('instant_call:incoming', callHandler);
      socket.off('direct:message_deleted', delHandler);
    };
  }, [socket, convId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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

  const joinIncomingCall = () => {
    setCallRoom(incomingCall);
    setIncomingCall(null);
  };

  const send = async (e) => {
    e.preventDefault();
    if ((!input.trim() && !mediaPreview) || sending) return;
    setSending(true);
    try {
      await api.post(`/direct/${convId}/messages`, {
        content: input.trim() || undefined,
        media_url: mediaPreview || undefined,
        reply_to_id: replyTo?.id || undefined,
      });
      setInput('');
      setMediaPreview(null);
      setReplyTo(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send');
    } finally {
      setSending(false);
    }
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
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setVoiceState('idle');
    setVoiceDataUrl(null);
    setVoiceTimer(0);
  };

  const sendVoice = async () => {
    if (!voiceDataUrl || sending) return;
    setSending(true);
    try {
      await api.post(`/direct/${convId}/messages`, { media_url: voiceDataUrl, reply_to_id: replyTo?.id || undefined });
      setVoiceState('idle');
      setVoiceDataUrl(null);
      setVoiceTimer(0);
      setReplyTo(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const openPartnerPeek = () => {
    setPeekProfile({ userId: partnerId, name: partnerName, photo: partnerPhoto, role: partnerRole });
  };

  const openSenderPeek = (msg) => {
    setPeekProfile({ userId: msg.sender_id, name: msg.sender_name, photo: msg.sender_photo, role: partnerRole });
  };

  const startReply = (m) => {
    setReplyTo({ id: m.id, content: m.content, sender_name: m.sender_id === user.id ? 'You' : m.sender_name });
    inputRef.current?.focus();
  };

  const deleteMsg = async (m) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.delete(`/direct/${convId}/messages/${m.id}`);
      setMessages(prev => prev.filter(x => x.id !== m.id));
    } catch { toast.error('Failed to delete'); }
  };

  const onTouchStart = (e, m) => {
    touchStartX.current = e.touches[0].clientX;
    touchMsgId.current = m.id;
  };
  const onTouchMove = (e, m) => {
    if (touchMsgId.current !== m.id) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    if (dx > 0) {
      const el = e.currentTarget;
      el.style.transform = `translateX(${Math.min(dx, 72)}px)`;
      el.style.transition = 'none';
    }
  };
  const onTouchEnd = (e, m) => {
    if (touchMsgId.current !== m.id) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const el = e.currentTarget;
    el.style.transform = '';
    el.style.transition = 'transform 0.2s ease';
    if (dx > 55) startReply(m);
    touchStartX.current = null;
    touchMsgId.current = null;
  };

  if (loading || !user) return null;

  return (
    <div className="page-shell flex flex-col" style={{ minHeight: '100dvh' }}>
      <Navbar />

      {/* ── Profile peek modal ── */}
      {peekProfile && (
        <UserProfilePeek
          userId={peekProfile.userId}
          name={peekProfile.name}
          photo={peekProfile.photo}
          role={peekProfile.role}
          onClose={() => setPeekProfile(null)}
          currentUserId={user.id}
        />
      )}

      {/* ── Media lightbox ── */}
      {lightboxIdx !== null && (() => {
        const allMedia = messages.filter(m=>m.media_url && !m.media_url.startsWith('data:video')).map(m=>m.media_url);
        return (
          <MediaLightbox
            media={allMedia}
            index={lightboxIdx}
            onClose={() => setLightboxIdx(null)}
            onPrev={() => setLightboxIdx(i => Math.max(0, i - 1))}
            onNext={() => setLightboxIdx(i => Math.min(allMedia.length - 1, i + 1))}
          />
        );
      })()}

      {/* ── Incoming call banner ── */}
      {incomingCall && !callRoom && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-modal"
          style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', minWidth: '260px' }}
        >
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'var(--primary-100)' }}>
            <Phone className="w-4 h-4" style={{ color: 'var(--primary)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
              {incomingCall.caller_name || 'Someone'} is calling…
            </p>
          </div>
          <button
            onClick={joinIncomingCall}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white flex-shrink-0"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            Join
          </button>
          <button onClick={() => setIncomingCall(null)} className="btn-ghost p-1 rounded-full flex-shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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

      {/* Chat header — on mobile pushed below the 48px top navbar bar */}
      <div
        className="fixed top-[56px] md:top-[64px] left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <button onClick={() => router.push('/messages')} className="btn-ghost p-2 rounded-full">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          onClick={openPartnerPeek}
          className="avatar w-9 h-9 text-sm font-bold flex items-center justify-center flex-shrink-0 overflow-hidden rounded-full transition-opacity hover:opacity-80 active:opacity-60 cursor-pointer"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif", border: 'none', padding: 0 }}
          title={`View ${partnerName}'s profile`}
        >
          {partnerPhoto
            ? <img src={partnerPhoto} alt={partnerName} className="w-full h-full object-cover"/>
            : partnerName?.[0]?.toUpperCase() || '?'}
        </button>
        <div className="flex-1 min-w-0">
          <button
            onClick={openPartnerPeek}
            className="font-semibold text-sm text-left hover:underline"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
          >
            {partnerName || 'Loading…'}
          </button>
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
        className="flex-1 overflow-y-auto px-4 pb-32 md:pb-24 pt-[116px] md:pt-[128px]"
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
              <div
                key={m.id}
                className={`flex gap-2 items-end group ${isMe ? 'flex-row-reverse' : ''}`}
                onTouchStart={e => onTouchStart(e, m)}
                onTouchMove={e => onTouchMove(e, m)}
                onTouchEnd={e => onTouchEnd(e, m)}
                style={{ touchAction: 'pan-y' }}
              >
                {!isMe && (
                  <button
                    onClick={() => openSenderPeek(m)}
                    className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0 mb-auto mt-auto overflow-hidden rounded-full transition-opacity hover:opacity-80 active:opacity-60"
                    style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', border: 'none', padding: 0, cursor: 'pointer' }}
                    title={`View ${m.sender_name}'s profile`}
                  >
                    {m.sender_photo
                      ? <img src={m.sender_photo} alt={m.sender_name} className="w-full h-full object-cover"/>
                      : m.sender_name?.[0]?.toUpperCase() || '?'}
                  </button>
                )}

                {/* Reply button — hover on desktop, always visible on mobile */}
                <button
                  onClick={() => startReply(m)}
                  className={`flex md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1.5 rounded-full flex-shrink-0 opacity-40 active:opacity-100 ${isMe ? 'order-last' : ''}`}
                  style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
                  title="Reply"
                >
                  <CornerUpLeft className="w-3.5 h-3.5" />
                </button>
                {isMe && (
                  <button
                    onClick={() => deleteMsg(m)}
                    className="flex md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1.5 rounded-full flex-shrink-0 opacity-0 active:opacity-100 order-last"
                    style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: '#ef4444' }}
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className={`max-w-[70%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  {m.reply_to_content && (
                    <div
                      className={`px-3 py-1.5 rounded-xl text-xs mb-1 max-w-full truncate`}
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderLeft: `3px solid var(--primary)`,
                        color: 'var(--text-secondary)',
                        opacity: 0.85,
                      }}
                    >
                      <span className="font-semibold" style={{ color: 'var(--primary)' }}>{m.reply_to_sender_name}</span>
                      {' · '}{m.reply_to_content}
                    </div>
                  )}
                  {m.media_url && (
                    <div className="mb-1">
                      {m.media_url.startsWith('data:audio') || m.media_url.startsWith('data:audio') || /audio/.test(m.media_url.split(';')[0])
                        ? <VoicePlayer src={m.media_url} isMe={isMe} />
                        : m.media_url.startsWith('data:video') || m.media_url.includes('video/')
                          ? <video src={m.media_url} controls className="w-full rounded-xl" style={{ maxHeight: '180px', maxWidth: '220px' }} />
                          : <img
                              src={m.media_url} alt="media" className="rounded-xl cursor-pointer"
                              style={{ maxHeight: '220px', maxWidth: '220px', objectFit: 'cover' }}
                              onClick={() => {
                                const allMedia = messages.filter(x=>x.media_url && !x.media_url.startsWith('data:video') && !x.media_url.startsWith('data:audio')).map(x=>x.media_url);
                                setLightboxIdx(allMedia.indexOf(m.media_url));
                              }}
                            />}
                    </div>
                  )}
                  {m.content && (
                    <div
                      className="px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                      style={{
                        backgroundColor: isMe ? 'var(--primary)' : 'var(--surface)',
                        color: isMe ? '#fff' : 'var(--text-primary)',
                        borderBottomRightRadius: isMe ? '4px' : undefined,
                        borderBottomLeftRadius: !isMe ? '4px' : undefined,
                      }}
                    >
                      {m.content}
                    </div>
                  )}
                  <p className="text-[10px] mt-0.5 px-1" style={{ color: 'var(--text-muted)' }}>{timeAgo(m.created_at)}</p>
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
        className="fixed bottom-[82px] md:bottom-0 left-0 right-0 border-t px-4 py-3 flex flex-col gap-2"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        {replyTo && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ backgroundColor: 'var(--surface)', borderLeft: '3px solid var(--primary)' }}>
            <CornerUpLeft className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold" style={{ color: 'var(--primary)' }}>{replyTo.sender_name}</p>
              <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{replyTo.content || '📷 Photo'}</p>
            </div>
            <button type="button" onClick={() => setReplyTo(null)} className="p-1 rounded-full flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {mediaPreview && (
          <div className="relative inline-block self-start">
            {mediaPreview.startsWith('data:video')
              ? <video src={mediaPreview} className="h-16 rounded-lg" />
              : <img src={mediaPreview} alt="preview" className="h-16 rounded-lg object-cover" />}
            <button
              type="button"
              onClick={() => setMediaPreview(null)}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        {voiceState === 'recording' && (
          <div className="flex gap-2 items-center">
            <div className="flex-1 flex items-center gap-3 px-4 py-2 rounded-full"
              style={{ backgroundColor: 'var(--surface)', border: '1.5px solid var(--primary)' }}>
              <span className="w-2 h-2 rounded-full animate-pulse flex-shrink-0" style={{ backgroundColor: '#ef4444' }} />
              <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {Math.floor(voiceTimer/60)}:{String(voiceTimer%60).padStart(2,'0')}
              </span>
              <div className="flex-1 flex items-center gap-px" style={{ height: '20px' }}>
                {WAVE.slice(0,16).map((h,i) => (
                  <div key={i} style={{ width:'3px', borderRadius:'2px', height:`${h}px`,
                    backgroundColor:'var(--primary)', opacity: 0.4 + (i%3)*0.2 }} />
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
            <button type="button" onClick={sendVoice} disabled={sending}
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--primary)' }}>
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
        )}
        {voiceState === 'idle' && (
          <div className="flex gap-2 items-center">
            <input type="file" ref={fileRef} className="hidden" accept="image/*,video/*" onChange={pickFile} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-ghost p-2 rounded-full flex-shrink-0"
            >
              <ImageIcon className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
            </button>
            <input
              ref={inputRef}
              className="input flex-1 rounded-full text-sm"
              placeholder="Type a message…"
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
              <button
                type="submit"
                disabled={(!input.trim() && !mediaPreview) || sending}
                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
