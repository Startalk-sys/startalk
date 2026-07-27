'use client';
import { useEffect, useState, useRef, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import InlineCall, { IncomingCallToast } from '@/components/InlineCall';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  MessageCircle, Rss, Users, Plus, Send, Heart,
  MoreVertical, Trash2, X, Check, Phone,
  ArrowLeft, Lock, Sparkles, Rocket, TrendingUp, Search,
  Image as ImageIcon, UserPlus, CornerUpLeft, Mic, Square, Play, Pause, Settings,
} from 'lucide-react';
import MediaLightbox from '@/components/MediaLightbox';
import { compressImage } from '@/lib/compressImage';
import UserProfilePeek from '@/components/UserProfilePeek';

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
  const fmt = (s) => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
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
          return <div key={i} style={{
            width: '3px', borderRadius: '2px', height: `${h}px`,
            backgroundColor: isMe ? (filled ? '#fff' : 'rgba(255,255,255,0.3)') : (filled ? 'var(--primary)' : 'var(--border)'),
            transition: 'background-color 0.1s',
          }} />;
        })}
      </div>
      <span className="text-[10px] font-semibold flex-shrink-0"
        style={{ color: isMe ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)' }}>
        {duration > 0 ? fmt(playing ? audioRef.current?.currentTime || 0 : duration) : '0:00'}
      </span>
    </div>
  );
}

const META = {
  investor: { label:'Investor Community', icon: TrendingUp, color:'#6366f1', bg:'#eef2ff' },
  startup:  { label:'Startup Community',  icon: Rocket,     color:'var(--primary)', bg:'#fff5f0' },
  newbie:   { label:'Newbie Community',   icon: Sparkles,   color:'#059669', bg:'#ecfdf5' },
};
const TAGS = ['General','Deal Flow','Fundraising','Hiring','Feedback','Market Trend','Looking For'];

function timeAgo(d) {
  const s = (Date.now()-new Date(d))/1000;
  if (s<60) return 'just now';
  if (s<3600) return `${Math.floor(s/60)}m`;
  if (s<86400) return `${Math.floor(s/3600)}h`;
  return new Date(d).toLocaleDateString();
}

function HomeBadge({ community }) {
  if (!community) return null;
  const labels = { investor:'Investor', startup:'Startup', newbie:'Newbie' };
  const colors = { investor:'#6366f1', startup:'var(--primary)', newbie:'#059669' };
  return (
    <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold ml-1"
      style={{ backgroundColor: colors[community]+'22', color: colors[community] }}>
      From {labels[community]}
    </span>
  );
}

// ── New Post Modal ────────────────────────────────────────────────
function NewPostModal({ slug, memberships, onClose, onCreated }) {
  const [form, setForm] = useState({
    title:'', body:'', tag:'General', post_type:'post',
    looking_for_role:'', looking_for_desc:'', cross_post_to:[],
  });
  const [media, setMedia]   = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error('File too large (max 20MB)'); return; }
    e.target.value = '';
    try {
      const compressed = await compressImage(file);
      setMedia(compressed);
    } catch { toast.error('Failed to process image'); }
  };

  const toggleCross = (c) => setForm(f => ({
    ...f, cross_post_to: f.cross_post_to.includes(c)
      ? f.cross_post_to.filter(x=>x!==c)
      : [...f.cross_post_to, c],
  }));

  const submit = async () => {
    if (!form.body.trim()) { toast.error('Body required'); return; }
    if (form.post_type==='looking_for' && !form.looking_for_desc.trim()) {
      toast.error('Describe what you are looking for'); return;
    }
    setLoading(true);
    try {
      const { data } = await api.post(`/community/${slug}/posts`, { ...form, media_url: media || undefined });
      onCreated(data);
      toast.success('Posted!');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to post');
    } finally { setLoading(false); }
  };

  const otherCommunities = ['investor','startup','newbie'].filter(c => c !== slug);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor:'rgba(0,0,0,0.6)' }}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="w-full max-w-lg rounded-2xl p-6 shadow-modal max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor:'var(--card)' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>New Post</h2>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4"/></button>
        </div>
        <div className="flex gap-2 mb-4">
          {[{v:'post',l:'Regular Post'},{v:'looking_for',l:'Looking For…'}].map(({v,l})=>(
            <button key={v} onClick={()=>setForm(f=>({...f,post_type:v}))}
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={{
                backgroundColor: form.post_type===v ? 'var(--primary)' : 'var(--surface)',
                color: form.post_type===v ? '#fff' : 'var(--text-secondary)',
              }}>{l}</button>
          ))}
        </div>
        <div className="space-y-3">
          <input className="input w-full" placeholder="Title (optional)" maxLength={200}
            value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} />
          <div className="flex gap-1.5 flex-wrap">
            {TAGS.map(t=>(
              <button key={t} onClick={()=>setForm(f=>({...f,tag:t}))}
                className="px-2.5 py-1 rounded-full text-xs font-semibold transition-all"
                style={{
                  backgroundColor: form.tag===t ? 'var(--primary)' : 'var(--surface)',
                  color: form.tag===t ? '#fff' : 'var(--text-muted)',
                }}>{t}</button>
            ))}
          </div>
          <textarea className="input w-full resize-none" rows={4} maxLength={2000}
            placeholder={form.post_type==='looking_for' ? 'Describe your opportunity…' : 'Share your thoughts…'}
            value={form.body} onChange={e=>setForm(f=>({...f,body:e.target.value}))} />
          {/* Image picker */}
          <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={pickFile} />
          {media ? (
            <div className="relative inline-block">
              <img src={media} alt="preview" className="h-28 rounded-xl object-cover" />
              <button type="button" onClick={() => setMedia(null)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
                style={{ backgroundColor: '#dc2626' }}>
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg transition-colors"
              style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}>
              <ImageIcon className="w-4 h-4" /> Add image
            </button>
          )}
          {form.post_type==='looking_for' && (
            <>
              <select className="input w-full" value={form.looking_for_role}
                onChange={e=>setForm(f=>({...f,looking_for_role:e.target.value}))}>
                <option value="">Who are you looking for? (optional)</option>
                <option value="investor">Investor</option>
                <option value="startup">Co-founder / Startup</option>
                <option value="newbie">Talent / Newbie</option>
                <option value="any">Anyone</option>
              </select>
              <textarea className="input w-full resize-none" rows={2}
                placeholder="What skills / qualities do you need? *"
                value={form.looking_for_desc} onChange={e=>setForm(f=>({...f,looking_for_desc:e.target.value}))} />
            </>
          )}
          {otherCommunities.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1.5" style={{ color:'var(--text-muted)' }}>Also post in:</p>
              <div className="flex gap-2">
                {otherCommunities.map(c => (
                  <button key={c} onClick={()=>toggleCross(c)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all capitalize"
                    style={{
                      backgroundColor: form.cross_post_to.includes(c) ? 'var(--primary)' : 'var(--surface)',
                      color: form.cross_post_to.includes(c) ? '#fff' : 'var(--text-muted)',
                    }}>{c}</button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">Cancel</button>
          <button onClick={submit} disabled={loading}
            className="btn-primary flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/> : <Send className="w-4 h-4"/>}
            Post
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Post Card ─────────────────────────────────────────────────────
function PostCard({ post, slug, onLike, onDelete, onAvatarClick, postRef }) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentMedia, setCommentMedia] = useState(null);
  const [commentReplyTo, setCommentReplyTo] = useState(null);
  const [loadingC, setLoadingC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  const commentFileRef = useRef(null);
  const commentInputRef = useRef(null);

  const pickCommentFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error('File too large (max 20MB)'); return; }
    e.target.value = '';
    try {
      const compressed = await compressImage(file);
      setCommentMedia(compressed);
    } catch { toast.error('Failed to process image'); }
  };

  useEffect(() => {
    const h = e => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const loadComments = async () => {
    setLoadingC(true);
    try {
      const { data } = await api.get(`/community/${slug}/posts/${post.id}/comments`);
      setComments(data);
    } catch { toast.error('Failed to load comments'); }
    finally { setLoadingC(false); }
  };

  const toggleComments = () => { if (!showComments) loadComments(); setShowComments(s=>!s); };

  const addComment = async () => {
    if (!commentText.trim() && !commentMedia) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/community/${slug}/posts/${post.id}/comments`, {
        body: commentText,
        media_url: commentMedia || undefined,
        reply_to_id: commentReplyTo?.id || undefined,
      });
      setComments(c => [...c, data]);
      setCommentText('');
      setCommentMedia(null);
      setCommentReplyTo(null);
    } catch { toast.error('Failed to comment'); }
    finally { setSubmitting(false); }
  };

  const startCommentReply = (c) => {
    setCommentReplyTo({ id: c.id, body: c.body, author_name: c.author_name });
    setCommentText(`@${c.author_name} `);
    commentInputRef.current?.focus();
  };

  const delComment = async (id) => {
    await api.delete(`/community/${slug}/comments/${id}`).catch(() => {});
    setComments(c => c.filter(x => x.id !== id));
  };

  const likeComment = async (id) => {
    try {
      const { data } = await api.post(`/community/${slug}/comments/${id}/like`);
      setComments(c => c.map(x => x.id === id ? { ...x, liked: data.liked, likes: data.likes } : x));
    } catch { /* silent */ }
  };

  const isLookingFor = post.post_type === 'looking_for';

  return (
    <div ref={postRef} className="card p-4" style={isLookingFor ? { border:'1.5px solid var(--primary-100)' } : {}}>
      {post.source_community && post.source_community !== slug && (
        <div className="flex items-center gap-1 mb-2 text-xs" style={{ color:'var(--text-muted)' }}>
          <ArrowLeft className="w-3 h-3" /> Cross-posted from {post.source_community} community
        </div>
      )}
      {isLookingFor && (
        <div className="flex items-center gap-1.5 mb-2 px-2 py-1 rounded-lg text-xs font-semibold"
          style={{ backgroundColor:'var(--primary-50)', color:'var(--primary)' }}>
          <Search className="w-3 h-3" />
          Looking for {post.looking_for_role || 'someone'}{post.looking_for_desc && ` · ${post.looking_for_desc}`}
        </div>
      )}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => onAvatarClick?.({ userId: post.author_id, name: post.author_name, photo: post.author_photo, role: post.author_role })}
            className="avatar w-8 h-8 text-xs font-bold flex items-center justify-center flex-shrink-0 overflow-hidden rounded-full transition-opacity hover:opacity-80"
            style={{ backgroundColor:'var(--primary-100)', color:'var(--primary)', fontFamily:"'Space Grotesk',sans-serif", border:'none', padding:0, cursor:'pointer' }}
          >
            {post.author_photo
              ? <img src={post.author_photo} alt={post.author_name} className="w-full h-full object-cover" />
              : post.author_name?.[0]?.toUpperCase()||'?'}
          </button>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-none" style={{ color:'var(--text-primary)' }}>
              {post.author_name}
              {post.author_home_community && post.author_home_community !== slug && (
                <HomeBadge community={post.author_home_community} />
              )}
            </p>
            <p className="text-xs mt-0.5" style={{ color:'var(--text-muted)' }}>
              {post.author_detail} · {timeAgo(post.created_at)}{post.tag && ` · #${post.tag}`}
            </p>
          </div>
        </div>
        {post.is_mine && (
          <div className="relative flex-shrink-0" ref={menuRef}>
            <button onClick={()=>setMenu(s=>!s)} className="btn-ghost p-1 rounded-full">
              <MoreVertical className="w-4 h-4"/>
            </button>
            {menu && (
              <div className="absolute right-0 top-7 z-10 rounded-xl shadow-modal py-1 min-w-[120px]"
                style={{ backgroundColor:'var(--card)', border:'1px solid var(--border)' }}>
                <button onClick={()=>{setMenu(false);onDelete(post.id);}}
                  className="flex items-center gap-2 w-full px-3 py-2 text-xs hover:bg-[var(--surface)]"
                  style={{ color:'#dc2626' }}>
                  <Trash2 className="w-3 h-3"/> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {post.title && (
        <h3 className="text-sm font-bold mb-1" style={{ color:'var(--text-primary)', fontFamily:"'Space Grotesk',sans-serif" }}>
          {post.title}
        </h3>
      )}
      {post.body && <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color:'var(--text-secondary)' }}>{post.body}</p>}
      {post.media_url && (
        <img src={post.media_url} alt="post media"
          className="mt-2 w-full rounded-xl object-cover cursor-pointer"
          style={{ maxHeight: '320px' }}
        />
      )}
      <div className="flex items-center gap-4 mt-3 pt-2" style={{ borderTop:'1px solid var(--border)' }}>
        <button onClick={()=>onLike(post.id)}
          className="flex items-center gap-1.5 text-xs transition-colors"
          style={{ color: post.liked ? '#ef4444' : 'var(--text-muted)' }}>
          <Heart className="w-3.5 h-3.5" style={{ fill: post.liked?'#ef4444':'transparent' }}/>
          {post.likes>0&&post.likes} Like
        </button>
        <button onClick={toggleComments}
          className="flex items-center gap-1.5 text-xs"
          style={{ color: showComments?'var(--primary)':'var(--text-muted)' }}>
          <MessageCircle className="w-3.5 h-3.5"/>
          {post.comment_count>0&&post.comment_count} {showComments?'Hide':'Comment'}
        </button>
      </div>
      {showComments && (
        <div className="mt-3 space-y-2">
          {loadingC ? <div className="text-xs text-center py-2" style={{color:'var(--text-muted)'}}>Loading…</div>
          : comments.length===0 ? <p className="text-xs text-center py-2" style={{color:'var(--text-muted)'}}>No comments yet.</p>
          : comments.map(c=>(
            <div key={c.id} className="flex gap-2">
              <button
                onClick={() => onAvatarClick?.({ userId: c.author_id, name: c.author_name, photo: c.author_photo, role: null })}
                className="avatar w-6 h-6 text-[10px] font-bold flex items-center justify-center flex-shrink-0 overflow-hidden rounded-full transition-opacity hover:opacity-80"
                style={{ backgroundColor:'var(--surface)', color:'var(--text-muted)', border:'none', padding:0, cursor:'pointer' }}
              >
                {c.author_photo
                  ? <img src={c.author_photo} alt={c.author_name} className="w-full h-full object-cover" />
                  : c.author_name?.[0]?.toUpperCase()||'?'}
              </button>
              <div className="flex-1 rounded-xl px-3 py-1.5 group/comment" style={{backgroundColor:'var(--surface)'}}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{color:'var(--text-primary)'}}>
                    {c.author_name}{c.home_community && <HomeBadge community={c.home_community}/>}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px]" style={{color:'var(--text-muted)'}}>{timeAgo(c.created_at)}</span>
                    {c.is_mine&&<button onClick={()=>delComment(c.id)} style={{color:'#dc2626'}}><Trash2 className="w-3 h-3"/></button>}
                  </div>
                </div>
                {c.reply_to_body && (
                  <div className="px-2 py-1 rounded-lg mt-0.5 mb-1 text-[10px] truncate"
                    style={{ backgroundColor: 'var(--border)', borderLeft: '2px solid var(--primary)', color: 'var(--text-secondary)' }}>
                    <span className="font-semibold" style={{ color: 'var(--primary)' }}>{c.reply_to_author_name}</span>
                    {': '}{c.reply_to_body}
                  </div>
                )}
                {c.body && <p className="text-xs mt-0.5" style={{color:'var(--text-secondary)'}}>{c.body}</p>}
                {c.media_url && (
                  <img src={c.media_url} alt="comment media"
                    className="mt-1 rounded-lg object-cover"
                    style={{ maxHeight: '140px', maxWidth: '100%' }}
                  />
                )}
                <div className="flex items-center gap-3 mt-1.5">
                  <button
                    onClick={() => likeComment(c.id)}
                    className="flex items-center gap-1 text-[10px] font-semibold transition-colors"
                    style={{ color: c.liked ? '#ef4444' : 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    <Heart className="w-3 h-3" style={{ fill: c.liked ? '#ef4444' : 'none' }} />
                    {c.likes > 0 && c.likes}
                  </button>
                  <button
                    onClick={() => startCommentReply(c)}
                    className="flex items-center gap-1 text-[10px] font-semibold"
                    style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    <CornerUpLeft className="w-3 h-3" /> Reply
                  </button>
                </div>
              </div>
            </div>
          ))}
          {commentReplyTo && (
            <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg mb-1" style={{ backgroundColor: 'var(--surface)', borderLeft: '2px solid var(--primary)' }}>
              <CornerUpLeft className="w-3 h-3 flex-shrink-0" style={{ color: 'var(--primary)' }} />
              <p className="text-xs flex-1 truncate" style={{ color: 'var(--text-secondary)' }}>
                <span className="font-semibold" style={{ color: 'var(--primary)' }}>{commentReplyTo.author_name}</span>
                {': '}{commentReplyTo.body}
              </p>
              <button onClick={() => { setCommentReplyTo(null); setCommentText(''); }} style={{ color: 'var(--text-muted)' }}>
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {commentMedia && (
            <div className="relative inline-block mb-1">
              <img src={commentMedia} alt="preview" className="h-16 rounded-lg object-cover" />
              <button onClick={() => setCommentMedia(null)}
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white"
                style={{ backgroundColor: '#dc2626' }}>
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <input type="file" ref={commentFileRef} className="hidden" accept="image/*" onChange={pickCommentFile} />
            <button onClick={() => commentFileRef.current?.click()}
              className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}>
              <ImageIcon className="w-3.5 h-3.5" />
            </button>
            <input ref={commentInputRef} className="input flex-1 text-xs py-2" placeholder="Comment…" maxLength={500}
              value={commentText} onChange={e=>setCommentText(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&addComment()} />
            <button onClick={addComment} disabled={(!commentText.trim()&&!commentMedia)||submitting}
              className="btn-primary px-3 py-2 rounded-lg flex-shrink-0">
              <Send className="w-3 h-3"/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Chat Bubble ───────────────────────────────────────────────────
function ChatBubble({ msg, isMe, onMediaClick, onAvatarClick, onReply, onDelete }) {
  const touchStartX = useRef(null);
  const rowRef = useRef(null);

  const onTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const onTouchMove = (e) => {
    const dx = e.touches[0].clientX - touchStartX.current;
    if (dx > 0 && rowRef.current) {
      rowRef.current.style.transform = `translateX(${Math.min(dx, 72)}px)`;
      rowRef.current.style.transition = 'none';
    }
  };
  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (rowRef.current) {
      rowRef.current.style.transform = '';
      rowRef.current.style.transition = 'transform 0.2s ease';
    }
    if (dx > 55) onReply?.(msg);
    touchStartX.current = null;
  };

  return (
    <div
      ref={rowRef}
      className={`flex gap-2 items-end group ${isMe?'flex-row-reverse':''}`}
      onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
      style={{ touchAction: 'pan-y' }}
    >
      {!isMe&&(
        <button
          onClick={() => onAvatarClick?.({ userId: msg.sender_id, name: msg.sender_name, photo: msg.sender_photo, role: msg.role })}
          className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-auto overflow-hidden rounded-full transition-opacity hover:opacity-80"
          style={{backgroundColor:'var(--primary-100)',color:'var(--primary)',border:'none',padding:0,cursor:'pointer'}}
        >
          {msg.sender_photo
            ? <img src={msg.sender_photo} alt={msg.sender_name} className="w-full h-full object-cover"/>
            : msg.sender_name?.[0]?.toUpperCase()||'?'}
        </button>
      )}

      {/* Desktop hover reply button */}
      <button
        onClick={() => onReply?.(msg)}
        className={`hidden md:flex opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full flex-shrink-0 ${isMe ? 'order-last' : ''}`}
        style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
        title="Reply"
      >
        <CornerUpLeft className="w-3.5 h-3.5" />
      </button>
      {isMe && onDelete && (
        <button
          onClick={() => onDelete(msg)}
          className="hidden md:flex opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full flex-shrink-0 order-last"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: '#ef4444' }}
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}

      <div className={`max-w-[70%] ${isMe?'items-end':'items-start'} flex flex-col gap-0.5`}>
        {!isMe&&(
          <span className="text-[10px] px-1" style={{color:'var(--text-muted)'}}>
            {msg.sender_name}{msg.home_community&&<HomeBadge community={msg.home_community}/>}
          </span>
        )}
        {msg.reply_to_content && (
          <div className="px-3 py-1.5 rounded-xl text-xs mb-0.5 max-w-full truncate"
            style={{ backgroundColor: 'var(--surface)', borderLeft: '3px solid var(--primary)', color: 'var(--text-secondary)', opacity: 0.85 }}>
            <span className="font-semibold" style={{ color: 'var(--primary)' }}>{msg.reply_to_sender_name}</span>
            {' · '}{msg.reply_to_content}
          </div>
        )}
        {msg.media_url && /^data:audio/.test(msg.media_url) ? (
          <VoicePlayer src={msg.media_url} isMe={isMe} />
        ) : (
          <div className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: isMe?'var(--primary)':'var(--surface)',
              borderBottomRightRadius: isMe?4:undefined,
              borderBottomLeftRadius: isMe?undefined:4,
            }}>
            {msg.media_url && (
              msg.media_url.startsWith('data:video') || msg.media_url.includes('video/')
                ? <video src={msg.media_url} controls className="max-w-[220px] max-h-[200px] block" />
                : <img src={msg.media_url} alt="media"
                    className="max-w-[220px] max-h-[200px] object-cover block cursor-pointer"
                    onClick={() => onMediaClick?.(msg.media_url)} />
            )}
            {msg.content && (
              <p className="px-3 py-2 text-sm" style={{ color: isMe?'#fff':'var(--text-primary)' }}>
                {msg.content}
              </p>
            )}
          </div>
        )}
        <span className="text-[10px] px-1" style={{color:'var(--text-muted)'}}>{timeAgo(msg.created_at)}</span>
      </div>
    </div>
  );
}

// ── Chat Input with media upload + voice ─────────────────────────
function ChatInput({ placeholder, onSend, replyTo, onCancelReply }) {
  const [text, setText] = useState('');
  const [media, setMedia] = useState(null);
  const [sending, setSending] = useState(false);
  const [voiceState, setVoiceState] = useState('idle'); // idle | recording | preview
  const [voiceTimer, setVoiceTimer] = useState(0);
  const [voiceDataUrl, setVoiceDataUrl] = useState(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error('File too large (max 20MB)'); return; }
    e.target.value = '';
    try {
      if (file.type.startsWith('image/')) {
        const compressed = await compressImage(file);
        setMedia(compressed);
      } else {
        const reader = new FileReader();
        reader.onload = () => setMedia(reader.result);
        reader.readAsDataURL(file);
      }
    } catch { toast.error('Failed to process file'); }
  };

  const send = async () => {
    if (!text.trim() && !media) return;
    setSending(true);
    try {
      await onSend(text.trim(), media || null, replyTo?.id || null);
      setText('');
      setMedia(null);
      onCancelReply?.();
    } catch { toast.error('Failed to send'); }
    finally { setSending(false); }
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
    } catch { toast.error('Microphone access denied'); }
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

  const sendVoice = async () => {
    if (!voiceDataUrl) return;
    setSending(true);
    try {
      await onSend('', voiceDataUrl, replyTo?.id || null);
      setVoiceState('idle');
      setVoiceDataUrl(null);
      setVoiceTimer(0);
      onCancelReply?.();
    } catch { toast.error('Failed to send'); }
    finally { setSending(false); }
  };

  return (
    <div className="p-3 space-y-2 flex-shrink-0" style={{borderTop:'1px solid var(--border)'}}>
      {replyTo && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ backgroundColor: 'var(--surface)', borderLeft: '3px solid var(--primary)' }}>
          <CornerUpLeft className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold" style={{ color: 'var(--primary)' }}>{replyTo.sender_name}</p>
            <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{replyTo.content || '🎤 Voice message'}</p>
          </div>
          <button onClick={onCancelReply} className="p-1 rounded-full" style={{ color: 'var(--text-muted)' }}>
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
              {Math.floor(voiceTimer/60)}:{String(voiceTimer%60).padStart(2,'0')}
            </span>
            <div className="flex-1 flex items-center gap-px" style={{ height: '20px' }}>
              {WAVE.slice(0,16).map((h,i) => (
                <div key={i} style={{ width:'3px', borderRadius:'2px', height:`${h}px`,
                  backgroundColor:'var(--primary)', opacity: 0.4+(i%3)*0.2 }} />
              ))}
            </div>
          </div>
          <button type="button" onClick={cancelRecording}
            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
            <X className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </button>
          <button type="button" onClick={stopRecording}
            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: '#ef4444' }}>
            <Square className="w-4 h-4 text-white" fill="white" />
          </button>
        </div>
      )}

      {voiceState === 'preview' && voiceDataUrl && (
        <div className="flex gap-2 items-center">
          <div className="flex-1"><VoicePlayer src={voiceDataUrl} isMe={false} /></div>
          <button type="button" onClick={cancelRecording}
            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
            <X className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </button>
          <button type="button" onClick={sendVoice} disabled={sending}
            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'var(--primary)' }}>
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      )}

      {voiceState === 'idle' && (
        <>
          {media && (
            <div className="relative inline-block">
              {media.startsWith('data:video')
                ? <video src={media} className="h-20 rounded-xl" />
                : <img src={media} alt="preview" className="h-20 rounded-xl object-cover"/>}
              <button onClick={()=>setMedia(null)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center"
                style={{backgroundColor:'#dc2626'}}>
                <X className="w-3 h-3 text-white"/>
              </button>
            </div>
          )}
          <div className="flex gap-2 items-center">
            <input type="file" ref={fileRef} className="hidden" accept="image/*,video/*" onChange={pickFile}/>
            <button onClick={()=>fileRef.current?.click()}
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              title="Attach photo/video"
              style={{backgroundColor:'var(--surface)',color:'var(--text-muted)'}}>
              <ImageIcon className="w-4 h-4"/>
            </button>
            <input ref={inputRef} className="input flex-1 text-sm py-2"
              placeholder={placeholder}
              value={text} onChange={e=>setText(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&send()} />
            {!text.trim() && !media ? (
              <button type="button" onClick={startRecording}
                className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: 'var(--primary)' }}>
                <Mic className="w-4 h-4 text-white" />
              </button>
            ) : (
              <button onClick={send} disabled={(!text.trim()&&!media)||sending}
                className="btn-primary px-3 py-2 rounded-lg flex-shrink-0">
                <Send className="w-4 h-4"/>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Members Drawer ────────────────────────────────────────────────
function MembersDrawer({ members, onCall, onClose }) {
  const [search, setSearch] = useState('');
  const filtered = members.filter(m => m.name?.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="fixed inset-0 z-40 bg-black/40 flex justify-end" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="w-full max-w-xs h-full flex flex-col shadow-modal"
        style={{backgroundColor:'var(--card)',borderLeft:'1px solid var(--border)'}}>
        <div className="flex items-center justify-between px-4 py-3" style={{borderBottom:'1px solid var(--border)'}}>
          <h3 className="text-sm font-bold" style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
            Members ({members.length})
          </h3>
          <button onClick={onClose} className="btn-ghost p-1 rounded-full"><X className="w-4 h-4"/></button>
        </div>
        <div className="px-3 py-2" style={{borderBottom:'1px solid var(--border)'}}>
          <input className="input text-xs py-2 w-full" placeholder="Search members…"
            value={search} onChange={e=>setSearch(e.target.value)} />
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filtered.map(m=>(
            <div key={m.user_id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-[var(--surface)] transition-colors">
              <div className="avatar w-8 h-8 text-xs font-bold flex items-center justify-center flex-shrink-0 overflow-hidden"
                style={{backgroundColor:'var(--primary-100)',color:'var(--primary)'}}>
                {m.photo_url
                  ? <img src={m.photo_url} alt={m.name} className="w-full h-full object-cover"/>
                  : m.name?.[0]?.toUpperCase()||'?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate" style={{color:'var(--text-primary)'}}>{m.name||'Unknown'}</p>
                {m.home_community&&<HomeBadge community={m.home_community}/>}
                {m.detail&&<p className="text-[10px] truncate" style={{color:'var(--text-muted)'}}>{m.detail}</p>}
              </div>
              <button onClick={()=>onCall(m)}
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 hover:bg-[var(--primary-100)]"
                title="Call">
                <Phone className="w-3.5 h-3.5" style={{color:'var(--primary)'}}/>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Groups Drawer ─────────────────────────────────────────────────
function GroupsDrawer({ groups, onSelectGroup, onClose }) {
  return (
    <div className="fixed inset-0 z-40 bg-black/40 flex justify-end" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="w-full max-w-xs h-full flex flex-col shadow-modal"
        style={{backgroundColor:'var(--card)',borderLeft:'1px solid var(--border)'}}>
        <div className="flex items-center justify-between px-4 py-3" style={{borderBottom:'1px solid var(--border)'}}>
          <h3 className="text-sm font-bold" style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
            My Groups
          </h3>
          <button onClick={onClose} className="btn-ghost p-1 rounded-full"><X className="w-4 h-4"/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {groups.length===0 ? (
            <p className="text-xs text-center py-8" style={{color:'var(--text-muted)'}}>
              No groups yet. Create one from the Communities page.
            </p>
          ) : groups.map(g=>(
            <button key={g.id} onClick={()=>{onSelectGroup(g);onClose();}}
              className="w-full text-left p-3 rounded-xl transition-colors hover:bg-[var(--primary-50)]"
              style={{backgroundColor:'var(--surface)'}}>
              <p className="text-sm font-semibold truncate"
                style={{color:'var(--text-primary)',fontFamily:"'Space Grotesk',sans-serif"}}>
                {g.name}
              </p>
              <p className="text-xs truncate" style={{color:'var(--text-muted)'}}>
                {g.member_count} members
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Add Member Modal ──────────────────────────────────────────────
function AddMemberModal({ group, onClose, onAdded }) {
  const [query, setQuery]       = useState('');
  const [results, setResults]   = useState([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding]     = useState(false);
  const existingIds = new Set((group.members||[]).map(m=>m.user_id));

  const search = async (q) => {
    setQuery(q);
    if (!q.trim()) { setResults([]); return; }
    setSearching(true);
    try {
      const { data } = await api.get(`/community/search-users?q=${encodeURIComponent(q)}`);
      setResults((data||[]).filter(u => !existingIds.has(u.id)));
    } catch { setResults([]); }
    finally { setSearching(false); }
  };

  const addOne = async (u) => {
    setAdding(true);
    try {
      await api.post(`/community/groups/${group.id}/invite`, { user_id: u.id });
      toast.success(`Invite sent to ${u.name}!`);
      setResults(r => r.filter(x => x.id !== u.id));
    } catch (err) {
      toast.error(err.response?.data?.error||'Failed to send invite');
    } finally { setAdding(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{backgroundColor:'rgba(0,0,0,0.6)'}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="w-full max-w-sm rounded-2xl p-5 shadow-modal" style={{backgroundColor:'var(--card)'}}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold" style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
            Add Members
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4"/></button>
        </div>
        <input
          className="input w-full rounded-xl text-sm mb-3"
          placeholder="Search by name…"
          value={query}
          onChange={e => search(e.target.value)}
          autoFocus
          style={{ backgroundColor: 'var(--surface)' }}
        />
        {searching && <p className="text-xs text-center py-2" style={{color:'var(--text-muted)'}}>Searching…</p>}
        {!searching && query.trim() && results.length === 0 && (
          <p className="text-xs text-center py-2" style={{color:'var(--text-muted)'}}>No users found</p>
        )}
        {!query.trim() && (
          <p className="text-xs text-center py-2" style={{color:'var(--text-muted)'}}>Type a name to search</p>
        )}
        <div className="max-h-56 overflow-y-auto space-y-1 mb-4">
          {results.map(u=>(
            <div key={u.id} className="flex items-center gap-2 w-full px-3 py-2 rounded-xl"
              style={{backgroundColor:'var(--surface)'}}>
              <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0 overflow-hidden"
                style={{backgroundColor:'var(--primary-100)',color:'var(--primary)'}}>
                {u.photo_url
                  ? <img src={u.photo_url} alt={u.name} className="w-full h-full object-cover"/>
                  : u.name?.[0]?.toUpperCase()||'?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate" style={{color:'var(--text-primary)'}}>{u.name}</p>
                <p className="text-[10px] capitalize" style={{color:'var(--text-muted)'}}>{u.role}</p>
              </div>
              <button onClick={() => addOne(u)} disabled={adding}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-white flex-shrink-0"
                style={{backgroundColor:'var(--primary)'}}>
                Add
              </button>
            </div>
          ))}
        </div>
        <button onClick={onClose} className="btn-secondary w-full py-2.5 rounded-lg">Close</button>
      </div>
    </div>
  );
}

// ── Group Chat Panel (full screen) ────────────────────────────────
function GroupChatPanel({ group, myUserId, socket, onStartCall, onClose }) {
  const [messages, setMessages]         = useState([]);
  const [showAddMember, setShowAddMember] = useState(false);
  const [groupMembers, setGroupMembers] = useState(group.members||[]);
  const [lightboxIdx, setLightboxIdx]   = useState(null);
  const [peekUser, setPeekUser]         = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    api.get(`/community/groups/${group.id}/chat`).then(r => setMessages(r.data)).catch(()=>{});
    if (socket) socket.emit('group:join_room', { group_id: group.id });
  }, [group.id, socket]);

  useEffect(() => {
    if (!socket) return;
    const handler = ({ group_id, message }) => {
      if (group_id === group.id) setMessages(m => [...m, message]);
    };
    const delHandler = ({ message_id }) => setMessages(m => m.filter(x => x.id !== message_id));
    socket.on('community:message', handler);
    socket.on('community:message_deleted', delHandler);
    return () => {
      socket.off('community:message', handler);
      socket.off('community:message_deleted', delHandler);
    };
  }, [socket, group.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages]);

  const [groupReply, setGroupReply] = useState(null);
  const [showGroupSettings, setShowGroupSettings] = useState(false);

  const deleteGroupMsg = async (msg) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.delete(`/community/groups/${group.id}/chat/${msg.id}`);
      setMessages(m => m.filter(x => x.id !== msg.id));
    } catch { toast.error('Failed to delete'); }
  };

  const isCreator = group.created_by === myUserId;
  const isGroupAdmin = (group.members||[]).find(m=>m.user_id===myUserId)?.role === 'admin';

  const handleSend = async (content, media_url, reply_to_id) => {
    await api.post(`/community/groups/${group.id}/chat`, { content, media_url, reply_to_id });
  };

  const leaveGroup = async () => {
    if (!confirm('Leave this group?')) return;
    try {
      await api.delete(`/community/groups/${group.id}/leave`);
      toast.success('Left group');
      onClose();
    } catch (err) { toast.error(err.response?.data?.error||'Failed to leave'); }
  };

  const deleteGroup = async () => {
    if (!confirm('Delete this group permanently? This cannot be undone.')) return;
    try {
      await api.delete(`/community/groups/${group.id}`);
      toast.success('Group deleted');
      onClose();
    } catch (err) { toast.error(err.response?.data?.error||'Failed to delete'); }
  };

  return (
    <div className="fixed top-[56px] md:top-[64px] left-0 right-0 bottom-0 z-[60] flex flex-col" style={{backgroundColor:'var(--bg)'}}>
      {peekUser && (
        <UserProfilePeek
          userId={peekUser.userId}
          name={peekUser.name}
          photo={peekUser.photo}
          role={peekUser.role}
          onClose={() => setPeekUser(null)}
          currentUserId={myUserId}
        />
      )}
      {showAddMember && (
        <AddMemberModal
          group={{...group, members:groupMembers}}
          onClose={()=>setShowAddMember(false)}
          onAdded={(ids)=>{ api.get(`/community/groups/${group.id}`).then(r=>setGroupMembers(r.data.members||[])).catch(()=>{}); }}
        />
      )}
      <div className="flex items-center gap-2 px-3 py-3 flex-shrink-0"
        style={{borderBottom:'1px solid var(--border)',backgroundColor:'var(--card)'}}>
        <button onClick={onClose} className="btn-ghost p-2 rounded-full flex-shrink-0">
          <ArrowLeft className="w-4 h-4"/>
        </button>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold truncate"
            style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
            {group.name}
          </h3>
          <p className="text-xs" style={{color:'var(--text-muted)'}}>{groupMembers.length} members</p>
        </div>
        <button onClick={()=>setShowAddMember(true)}
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
          style={{backgroundColor:'var(--primary-100)'}} title="Add member">
          <UserPlus className="w-4 h-4" style={{color:'var(--primary)'}}/>
        </button>
        <button onClick={onStartCall}
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
          style={{backgroundColor:'var(--primary-100)'}}>
          <Phone className="w-4 h-4" style={{color:'var(--primary)'}}/>
        </button>
        <button onClick={()=>setShowGroupSettings(true)} className="btn-ghost p-2 rounded-full flex-shrink-0" title="Settings">
          <Settings className="w-4 h-4" style={{color:'var(--text-muted)'}}/>
        </button>
      </div>
      {showGroupSettings && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{backgroundColor:'rgba(0,0,0,0.6)'}}>
          <div className="w-full max-w-sm rounded-2xl shadow-modal p-5" style={{backgroundColor:'var(--card)'}}>
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold" style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>Group Settings</p>
              <button onClick={()=>setShowGroupSettings(false)} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4"/></button>
            </div>
            <div className="space-y-2">
              {!isCreator && (
                <button onClick={leaveGroup}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold"
                  style={{backgroundColor:'var(--surface)',color:'var(--text-primary)'}}>
                  Leave Group
                </button>
              )}
              {isCreator && (
                <button onClick={deleteGroup}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-white"
                  style={{backgroundColor:'#ef4444'}}>
                  Delete Group
                </button>
              )}
              <button onClick={()=>setShowGroupSettings(false)}
                className="w-full py-2.5 rounded-xl text-sm font-semibold"
                style={{backgroundColor:'var(--surface)',color:'var(--text-muted)'}}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {lightboxIdx !== null && (() => {
        const allMedia = messages.filter(m=>m.media_url).map(m=>m.media_url);
        return (
          <MediaLightbox
            media={allMedia}
            index={lightboxIdx}
            onClose={()=>setLightboxIdx(null)}
            onPrev={()=>setLightboxIdx(i=>Math.max(0,i-1))}
            onNext={()=>setLightboxIdx(i=>Math.min(allMedia.length-1,i+1))}
          />
        );
      })()}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length===0&&(
          <p className="text-xs text-center py-8" style={{color:'var(--text-muted)'}}>No messages yet. Say hello!</p>
        )}
        {messages.map(m=>{
          const allMedia = messages.filter(x=>x.media_url).map(x=>x.media_url);
          return (
            <ChatBubble key={m.id} msg={m} isMe={m.sender_id===myUserId}
              onMediaClick={url=>setLightboxIdx(allMedia.indexOf(url))}
              onAvatarClick={setPeekUser}
              onReply={msg => setGroupReply({ id: msg.id, content: msg.content, sender_name: msg.sender_id === myUserId ? 'You' : msg.sender_name })}
              onDelete={deleteGroupMsg} />
          );
        })}
        <div ref={bottomRef}/>
      </div>
      <ChatInput placeholder="Message group…" onSend={handleSend} replyTo={groupReply} onCancelReply={() => setGroupReply(null)}/>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
function CommunityPageInner() {
  const { slug }          = useParams();
  const { user, loading } = useAuth();
  const { socket }        = useSocket();
  const router            = useRouter();
  const searchParams      = useSearchParams();

  const [tab, setTab]                   = useState(() => searchParams?.get('tab') || 'chat');
  const [peekUser, setPeekUser]         = useState(null);
  const highlightId                     = searchParams?.get('highlight');
  const postRefs                        = useRef({});
  const [info, setInfo]                 = useState(null);
  const [members, setMembers]           = useState([]);
  const [groups, setGroups]             = useState([]);
  const [posts, setPosts]               = useState([]);
  const [chatMsgs, setChatMsgs]         = useState([]);
  const [loadingData, setLoadingData]   = useState(true);
  const [showNewPost, setShowNewPost]   = useState(false);
  const [memberships, setMemberships]   = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showMembersDrawer, setShowMembersDrawer] = useState(false);
  const [showGroupsDrawer, setShowGroupsDrawer]   = useState(false);
  const [activeCall, setActiveCall]     = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [chatLightboxIdx, setChatLightboxIdx] = useState(null);

  const chatBottomRef = useRef(null);
  const validSlugs = ['investor','startup','newbie'];
  const meta = META[slug] || META.startup;

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && !validSlugs.includes(slug)) router.push('/community');
  }, [user, loading, slug, router]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoadingData(true);
      try {
        const [infoR, membR, chatR, postsR, groupsR, myCommR] = await Promise.all([
          api.get(`/community/${slug}`),
          api.get(`/community/${slug}/members`).catch(()=>({data:[]})),
          api.get(`/community/${slug}/chat`).catch(()=>({data:[]})),
          api.get(`/community/${slug}/posts`).catch(()=>({data:[]})),
          api.get('/community/groups/list').catch(()=>({data:[]})),
          api.get('/community/my-communities').catch(()=>({data:[]})),
        ]);
        setInfo(infoR.data);
        setMembers(membR.data);
        setChatMsgs(chatR.data);
        setPosts(postsR.data);
        setGroups(groupsR.data);
        setMemberships(myCommR.data.map(m=>m.community));
      } catch (err) {
        if (err.response?.status === 403) router.push('/community');
      } finally { setLoadingData(false); }
    };
    load();
  }, [user, slug]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('community:join_room', { community: slug });

    const onMessage  = ({ community, message }) => { if (community === slug) setChatMsgs(m => [...m, message]); };
    const onMsgDeleted = ({ message_id }) => setChatMsgs(m => m.filter(x => x.id !== message_id));
    const onIncoming = (call) => setIncomingCall(call);
    const onAccepted = ({ call_id, room_url, token }) => { setActiveCall({ call_id, room_url, token }); toast.dismiss(); };
    const onDeclined = () => { toast('Call was declined.'); setActiveCall(null); };
    const onEnded    = () => { setActiveCall(null); };
    const onGroupCall = ({ call_id, room_url, token, caller_name }) => {
      toast(`${caller_name} started a group call`, { duration: 10000 });
      setIncomingCall({ call_id, room_url, token, caller_name, is_group: true });
    };

    const onGroupInviteRequest = ({ invite_id, group_name, inviter_name }) => {
      toast((t) => (
        <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
          <p style={{margin:0,fontWeight:600,fontSize:'14px'}}>{inviter_name} invited you to <b>{group_name}</b></p>
          <div style={{display:'flex',gap:'8px'}}>
            <button
              style={{flex:1,padding:'6px 12px',borderRadius:'8px',background:'var(--primary)',color:'#fff',border:'none',cursor:'pointer',fontWeight:600,fontSize:'13px'}}
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  await api.post(`/community/groups/invites/${invite_id}/accept`);
                  toast.success(`Joined ${group_name}!`);
                } catch(e){ toast.error('Failed to join'); }
              }}>Accept</button>
            <button
              style={{flex:1,padding:'6px 12px',borderRadius:'8px',background:'var(--surface)',color:'var(--text-primary)',border:'none',cursor:'pointer',fontSize:'13px'}}
              onClick={async () => {
                toast.dismiss(t.id);
                await api.post(`/community/groups/invites/${invite_id}/decline`).catch(()=>{});
              }}>Decline</button>
          </div>
        </div>
      ), { duration: 30000 });
    };

    socket.on('community:message',          onMessage);
    socket.on('community:message_deleted',  onMsgDeleted);
    socket.on('call:incoming',              onIncoming);
    socket.on('call:accepted',              onAccepted);
    socket.on('call:declined',              onDeclined);
    socket.on('call:ended',                 onEnded);
    socket.on('call:group_started',         onGroupCall);
    socket.on('community:group_invite_request', onGroupInviteRequest);

    return () => {
      socket.emit('community:leave_room', { community: slug });
      socket.off('community:message',          onMessage);
      socket.off('community:message_deleted',  onMsgDeleted);
      socket.off('call:incoming',              onIncoming);
      socket.off('call:accepted',              onAccepted);
      socket.off('call:declined',              onDeclined);
      socket.off('call:ended',                 onEnded);
      socket.off('call:group_started',         onGroupCall);
      socket.off('community:group_invite_request', onGroupInviteRequest);
    };
  }, [socket, slug]);

  useEffect(() => { chatBottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [chatMsgs]);

  useEffect(() => {
    if (!highlightId || tab !== 'posts' || posts.length === 0) return;
    const el = postRefs.current[highlightId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.transition = 'box-shadow 0.3s';
      el.style.boxShadow = '0 0 0 2px var(--primary)';
      setTimeout(() => { if (el) el.style.boxShadow = ''; }, 2000);
    }
  }, [highlightId, tab, posts]);

  const [chatReply, setChatReply] = useState(null);

  const handleChatSend = async (content, media_url, reply_to_id) => {
    await api.post(`/community/${slug}/chat`, { content, media_url, reply_to_id });
  };

  const deleteChatMsg = async (msg) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.delete(`/community/${slug}/chat/${msg.id}`);
      setChatMsgs(m => m.filter(x => x.id !== msg.id));
    } catch { toast.error('Failed to delete'); }
  };

  const handleLike = async (postId) => {
    const { data } = await api.post(`/community/${slug}/posts/${postId}/like`);
    setPosts(ps => ps.map(p => p.id===postId ? {...p, liked:data.liked, likes:data.likes} : p));
  };

  const handleDeletePost = async (postId) => {
    if (!confirm('Delete post?')) return;
    await api.delete(`/community/${slug}/posts/${postId}`);
    setPosts(ps => ps.filter(p=>p.id!==postId));
    toast.success('Deleted');
  };

  const handleCall = async (member) => {
    try {
      const { data } = await api.post('/community/calls/initiate', { callee_id: member.user_id });
      setActiveCall({ ...data, other_name: member.name });
      toast('Calling…', { duration: 30000 });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to call');
    }
  };

  const acceptCall = async (call_id) => {
    try {
      const { data } = await api.post(`/community/calls/${call_id}/accept`);
      setIncomingCall(null);
      setActiveCall({ call_id, room_url: data.room_url, token: data.token });
    } catch { toast.error('Failed to accept'); }
  };

  const declineCall = async (call_id) => {
    await api.post(`/community/calls/${call_id}/decline`).catch(()=>{});
    setIncomingCall(null);
  };

  const startGroupCall = async () => {
    if (!selectedGroup) return;
    try {
      const { data } = await api.post(`/community/groups/${selectedGroup.id}/call/start`);
      setActiveCall({ call_id: data.call_id, room_url: data.room_url, token: data.token });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start call');
    }
  };

  const joinGroupCall = (call) => {
    setIncomingCall(null);
    setActiveCall({ call_id: call.call_id, room_url: call.room_url, token: call.token });
  };

  if (loading || !user) return null;

  if (loadingData) return (
    <div className="page-shell">
      <Navbar/>
      <main className="max-w-feed mx-auto px-4 py-8">
        <div className="skeleton h-16 rounded-xl mb-4"/>
        <div className="skeleton h-96 rounded-xl"/>
      </main>
    </div>
  );

  if (info && !info.membership) {
    return (
      <div className="page-shell">
        <Navbar/>
        <main className="max-w-lg mx-auto px-4 py-20 text-center">
          <Lock className="w-10 h-10 mx-auto mb-4" style={{color:'var(--primary)'}}/>
          <h1 className="text-xl font-bold mb-2" style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
            Join this community first
          </h1>
          <p className="text-sm mb-5" style={{color:'var(--text-secondary)'}}>
            You need to join {meta.label} before you can chat or post.
          </p>
          <button onClick={()=>router.push('/community')} className="btn-primary px-6 py-2.5 rounded-lg">
            Go to Communities
          </button>
        </main>
      </div>
    );
  }

  const Icon = meta.icon;

  return (
    <div className="page-shell">
      <Navbar/>

      {peekUser && (
        <UserProfilePeek
          userId={peekUser.userId}
          name={peekUser.name}
          photo={peekUser.photo}
          role={peekUser.role}
          onClose={() => setPeekUser(null)}
          currentUserId={user.id}
        />
      )}

      {/* Group chat — full screen overlay */}
      {selectedGroup && (
        <GroupChatPanel
          group={selectedGroup}
          myUserId={user.id}
          socket={socket}
          onStartCall={startGroupCall}
          onClose={()=>setSelectedGroup(null)}
        />
      )}

      {activeCall && <InlineCall callData={activeCall} onEnd={()=>setActiveCall(null)}/>}

      {incomingCall && !incomingCall.is_group && (
        <IncomingCallToast call={incomingCall} onAccept={acceptCall} onDecline={declineCall}/>
      )}
      {incomingCall && incomingCall.is_group && (
        <div className="fixed bottom-24 right-4 z-[200] w-72 rounded-2xl p-4 shadow-modal"
          style={{backgroundColor:'var(--card)',border:'2px solid #059669'}}>
          <p className="text-sm font-bold mb-1" style={{color:'var(--text-primary)'}}>
            {incomingCall.caller_name} started a group call
          </p>
          <div className="flex gap-2 mt-2">
            <button onClick={()=>setIncomingCall(null)} className="flex-1 py-2 rounded-xl text-xs"
              style={{backgroundColor:'#fef2f2',color:'#dc2626'}}>Ignore</button>
            <button onClick={()=>joinGroupCall(incomingCall)} className="flex-1 py-2 rounded-xl text-xs"
              style={{backgroundColor:'#dcfce7',color:'#16a34a'}}>Join Call</button>
          </div>
        </div>
      )}

      {showNewPost && (
        <NewPostModal slug={slug} memberships={memberships}
          onClose={()=>setShowNewPost(false)}
          onCreated={p=>setPosts(ps=>[{...p,likes:0,liked:false,comment_count:0,is_mine:true,author_name:'You',author_role:user.role},...ps])}
        />
      )}

      {showMembersDrawer && (
        <MembersDrawer
          members={members.filter(m=>m.user_id!==user.id)}
          onCall={m=>{handleCall(m);setShowMembersDrawer(false);}}
          onClose={()=>setShowMembersDrawer(false)}
        />
      )}
      {showGroupsDrawer && (
        <GroupsDrawer
          groups={groups}
          onSelectGroup={g=>{setSelectedGroup(g);setShowGroupsDrawer(false);}}
          onClose={()=>setShowGroupsDrawer(false)}
        />
      )}

      <main className="max-w-feed mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          <button onClick={()=>router.push('/community')} className="btn-ghost p-2 rounded-full">
            <ArrowLeft className="w-4 h-4"/>
          </button>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{backgroundColor:meta.bg}}>
            <Icon className="w-5 h-5" style={{color:meta.color}}/>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold truncate"
              style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
              {meta.label}
            </h1>
            <p className="text-xs" style={{color:'var(--text-muted)'}}>
              {info?.member_count??'—'} members
            </p>
          </div>
          <button onClick={()=>setShowGroupsDrawer(s=>!s)}
            className="btn-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5"/> Groups
          </button>
          <button onClick={()=>setShowMembersDrawer(s=>!s)}
            className="btn-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5"/> Members
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 p-1 rounded-xl" style={{backgroundColor:'var(--surface)'}}>
          {[{id:'chat',label:'Live Chat',icon:MessageCircle},{id:'posts',label:'Posts',icon:Rss}].map(({id,label,icon:TIcon})=>(
            <button key={id} onClick={()=>setTab(id)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all"
              style={{
                backgroundColor:tab===id?'var(--card)':'transparent',
                color:tab===id?'var(--primary)':'var(--text-muted)',
                boxShadow:tab===id?'var(--shadow-sm)':'none',
              }}>
              <TIcon className="w-4 h-4"/> {label}
            </button>
          ))}
        </div>

        {/* CHAT TAB — full width */}
        {tab==='chat'&&(
          <div className="card flex flex-col" style={{height:'calc(100vh - 260px)',minHeight:'400px'}}>
            {chatLightboxIdx !== null && (() => {
              const allMedia = chatMsgs.filter(m=>m.media_url).map(m=>m.media_url);
              return (
                <MediaLightbox
                  media={allMedia}
                  index={chatLightboxIdx}
                  onClose={()=>setChatLightboxIdx(null)}
                  onPrev={()=>setChatLightboxIdx(i=>Math.max(0,i-1))}
                  onNext={()=>setChatLightboxIdx(i=>Math.min(allMedia.length-1,i+1))}
                />
              );
            })()}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMsgs.length===0&&(
                <p className="text-xs text-center py-8" style={{color:'var(--text-muted)'}}>
                  No messages yet. Say hello!
                </p>
              )}
              {chatMsgs.map(m=>{
                const allMedia = chatMsgs.filter(x=>x.media_url).map(x=>x.media_url);
                return (
                  <ChatBubble key={m.id} msg={m} isMe={m.sender_id===user.id}
                    onMediaClick={url=>setChatLightboxIdx(allMedia.indexOf(url))}
                    onAvatarClick={setPeekUser}
                    onReply={msg => setChatReply({ id: msg.id, content: msg.content, sender_name: msg.sender_id === user.id ? 'You' : msg.sender_name })}
                    onDelete={deleteChatMsg} />
                );
              })}
              <div ref={chatBottomRef}/>
            </div>
            <ChatInput placeholder={`Message ${meta.label}…`} onSend={handleChatSend} replyTo={chatReply} onCancelReply={() => setChatReply(null)}/>
          </div>
        )}

        {/* POSTS TAB */}
        {tab==='posts'&&(
          <>
            <button onClick={()=>setShowNewPost(true)}
              className="w-full mb-4 card p-4 flex items-center gap-3 cursor-pointer"
              style={{border:'1.5px dashed var(--border)'}}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{backgroundColor:'var(--primary-100)'}}>
                <Plus className="w-4 h-4" style={{color:'var(--primary)'}}/>
              </div>
              <span className="text-sm" style={{color:'var(--text-muted)'}}>
                Share a post, raise funds, or post a looking-for…
              </span>
            </button>
            {posts.length===0?(
              <div className="text-center py-16 text-sm" style={{color:'var(--text-muted)'}}>No posts yet.</div>
            ):(
              <div className="space-y-4">
                {posts.map(p=>(
                  <PostCard key={p.id} post={p} slug={slug}
                    onLike={handleLike} onDelete={handleDeletePost}
                    onAvatarClick={setPeekUser}
                    postRef={el => { postRefs.current[p.id] = el; }} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense>
      <CommunityPageInner />
    </Suspense>
  );
}
