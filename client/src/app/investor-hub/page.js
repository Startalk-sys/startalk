'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Rss, Users, Calendar, Plus, Heart, MessageCircle, Edit2, Trash2,
  Send, ChevronDown, ChevronUp, MoreVertical, X, Video, Mail,
  TrendingUp, Handshake, BarChart2, HelpCircle, Check, Clock,
  Star, ArrowRight, Lock,
} from 'lucide-react';

const TAGS = ['Deal Flow', 'Co-Investment', 'Market Trend', 'Other'];

// ── helpers ──────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

const TAG_ICONS = {
  'Deal Flow':    <TrendingUp className="w-3 h-3" />,
  'Co-Investment':<Handshake className="w-3 h-3" />,
  'Market Trend': <BarChart2 className="w-3 h-3" />,
  'Other':        <HelpCircle className="w-3 h-3" />,
};

// ── Star colour by rating ─────────────────────────────────────────
function starColor(rating) {
  if (rating <= 2) return '#EF4444';
  if (rating === 3) return '#EAB308';
  return '#22C55E';
}

// ── Star display ─────────────────────────────────────────────────
function StarDisplay({ value }) {
  const color = value ? starColor(Math.round(value)) : 'var(--border)';
  return (
    <span className="flex gap-0.5 items-center">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className="w-3 h-3"
          style={{ fill: i <= value ? color : 'transparent', color: i <= value ? color : 'var(--border)' }} />
      ))}
    </span>
  );
}

// ── New Post Modal ───────────────────────────────────────────────
function NewPostModal({ onClose, onCreated }) {
  const [form, setForm]     = useState({ title: '', body: '', tag: 'Deal Flow' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.title.trim()) { toast.error('Title required'); return; }
    if (!form.body.trim())  { toast.error('Body required');  return; }
    setLoading(true);
    try {
      const { data } = await api.post('/community/investor-hub/posts', form);
      onCreated(data);
      onClose();
      toast.success('Post published');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
            New Post
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>

        <div className="space-y-4">
          <input className="input w-full" placeholder="Title *" maxLength={200}
            value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} autoFocus />

          <div className="flex gap-2 flex-wrap">
            {TAGS.map(t => (
              <button key={t} type="button" onClick={() => setForm(f => ({ ...f, tag: t }))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  backgroundColor: form.tag === t ? 'var(--primary)' : 'var(--surface)',
                  color: form.tag === t ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${form.tag === t ? 'var(--primary)' : 'var(--border)'}`,
                }}>
                {TAG_ICONS[t]} {t}
              </button>
            ))}
          </div>

          <textarea className="input w-full resize-none" rows={5} maxLength={2000}
            placeholder="Share your insight, deal flow update, or market thought…"
            value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
          <p className="text-xs text-right" style={{ color: 'var(--text-muted)' }}>{form.body.length}/2000</p>
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">Cancel</button>
          <button onClick={handleSubmit} disabled={loading}
            className="btn-primary flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
            Publish
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Edit Post Modal ──────────────────────────────────────────────
function EditPostModal({ post, onClose, onSaved }) {
  const [form, setForm]     = useState({ title: post.title, body: post.body, tag: post.tag });
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!form.title.trim() || !form.body.trim()) { toast.error('Title and body required'); return; }
    setLoading(true);
    try {
      const { data } = await api.patch(`/community/investor-hub/posts/${post.id}`, form);
      onSaved(data);
      onClose();
      toast.success('Post updated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>Edit Post</h2>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-4">
          <input className="input w-full" placeholder="Title" maxLength={200}
            value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          <div className="flex gap-2 flex-wrap">
            {TAGS.map(t => (
              <button key={t} type="button" onClick={() => setForm(f => ({ ...f, tag: t }))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  backgroundColor: form.tag === t ? 'var(--primary)' : 'var(--surface)',
                  color: form.tag === t ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${form.tag === t ? 'var(--primary)' : 'var(--border)'}`,
                }}>
                {TAG_ICONS[t]} {t}
              </button>
            ))}
          </div>
          <textarea className="input w-full resize-none" rows={5} maxLength={2000}
            value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">Cancel</button>
          <button onClick={handleSave} disabled={loading}
            className="btn-primary flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Request Meeting Modal ────────────────────────────────────────
function MeetingRequestModal({ investor, onClose, onSent }) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    setLoading(true);
    try {
      await api.post('/community/investor-hub/meetings', {
        requestee_id: investor.user_id || investor.id,
        message: message.trim() || undefined,
      });
      toast.success(`Meeting request sent to ${investor.name}`);
      onSent();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
            Request Meeting
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
          Sending a video meeting request to <strong>{investor.name}</strong>
          {investor.firm && <> at <strong>{investor.firm}</strong></>}.
          They'll receive a notification and can accept or decline.
        </p>
        <textarea className="input w-full resize-none" rows={3} maxLength={300}
          placeholder="Optional message — what do you want to discuss?"
          value={message} onChange={e => setMessage(e.target.value)} />
        <p className="text-xs text-right mt-1" style={{ color: 'var(--text-muted)' }}>{message.length}/300</p>
        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">Cancel</button>
          <button onClick={handleSend} disabled={loading}
            className="btn-primary flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Video className="w-4 h-4" />}
            Send Request
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Post Card ────────────────────────────────────────────────────
function PostCard({ post, onLike, onDelete, onEdit }) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments]         = useState([]);
  const [commentText, setCommentText]   = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showMenu, setShowMenu]         = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = e => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const loadComments = async () => {
    if (loadingComments) return;
    setLoadingComments(true);
    try {
      const { data } = await api.get(`/community/investor-hub/posts/${post.id}/comments`);
      setComments(data);
    } catch {
      toast.error('Failed to load comments');
    } finally {
      setLoadingComments(false);
    }
  };

  const toggleComments = () => {
    if (!showComments) loadComments();
    setShowComments(s => !s);
  };

  const submitComment = async () => {
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const { data } = await api.post(`/community/investor-hub/posts/${post.id}/comments`, { body: commentText.trim() });
      setComments(c => [...c, data]);
      setCommentText('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to post comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const deleteComment = async (commentId) => {
    try {
      await api.delete(`/community/investor-hub/comments/${commentId}`);
      setComments(c => c.filter(x => x.id !== commentId));
    } catch {
      toast.error('Failed to delete comment');
    }
  };

  return (
    <div className="card p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="avatar w-9 h-9 text-sm font-bold flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily:"'Space Grotesk',sans-serif" }}>
            {post.author_name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
              {post.author_name || 'Unknown'}
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {post.author_firm && <>{post.author_firm} · </>}{timeAgo(post.created_at)}
              {post.updated_at !== post.created_at && ' · edited'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {post.tag && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
              style={{ backgroundColor: 'var(--primary-50)', color: 'var(--primary)' }}>
              {TAG_ICONS[post.tag]} {post.tag}
            </span>
          )}
          {post.is_mine && (
            <div className="relative" ref={menuRef}>
              <button onClick={() => setShowMenu(s => !s)} className="btn-ghost p-1.5 rounded-full">
                <MoreVertical className="w-4 h-4" />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-8 z-10 rounded-xl shadow-modal py-1 min-w-[130px]"
                  style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
                  <button onClick={() => { setShowMenu(false); onEdit(post); }}
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-[var(--surface)] transition-colors"
                    style={{ color: 'var(--text-primary)' }}>
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button onClick={() => { setShowMenu(false); onDelete(post.id); }}
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-[var(--surface)] transition-colors"
                    style={{ color: '#dc2626' }}>
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <h3 className="text-sm font-bold mb-1" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
        {post.title}
      </h3>
      <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
        {post.body}
      </p>

      {/* Actions */}
      <div className="flex items-center gap-4 mt-4 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
        <button onClick={() => onLike(post.id)}
          className="flex items-center gap-1.5 text-sm transition-colors"
          style={{ color: post.liked ? 'var(--primary)' : 'var(--text-muted)' }}>
          <Heart className="w-4 h-4" style={{ fill: post.liked ? 'var(--primary)' : 'transparent' }} />
          {post.likes > 0 && <span className="text-xs font-semibold">{post.likes}</span>}
          Like
        </button>
        <button onClick={toggleComments}
          className="flex items-center gap-1.5 text-sm transition-colors"
          style={{ color: showComments ? 'var(--primary)' : 'var(--text-muted)' }}>
          <MessageCircle className="w-4 h-4" />
          {post.comment_count > 0 && <span className="text-xs font-semibold">{post.comment_count}</span>}
          {showComments ? 'Hide' : 'Comment'}
          {showComments ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* Comments section */}
      {showComments && (
        <div className="mt-4 space-y-3">
          {loadingComments ? (
            <div className="text-xs text-center py-2" style={{ color: 'var(--text-muted)' }}>Loading…</div>
          ) : comments.length === 0 ? (
            <p className="text-xs text-center py-2" style={{ color: 'var(--text-muted)' }}>No comments yet. Be first.</p>
          ) : (
            comments.map(c => (
              <div key={c.id} className="flex gap-2.5">
                <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}>
                  {c.author_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{c.author_name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{timeAgo(c.created_at)}</span>
                      {c.is_mine && (
                        <button onClick={() => deleteComment(c.id)} className="text-xs" style={{ color: '#dc2626' }}>
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{c.body}</p>
                </div>
              </div>
            ))
          )}

          {/* Comment input */}
          <div className="flex gap-2">
            <input className="input flex-1 text-sm py-2" placeholder="Write a comment…" maxLength={500}
              value={commentText} onChange={e => setCommentText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && submitComment()} />
            <button onClick={submitComment} disabled={!commentText.trim() || submittingComment}
              className="btn-primary px-3 py-2 rounded-lg flex-shrink-0">
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Investors Tab ─────────────────────────────────────────────────
function InvestorsTab() {
  const [investors, setInvestors] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [meetingTarget, setMeetingTarget] = useState(null);
  const [meetingStatuses, setMeetingStatuses] = useState({});

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/community/investor-hub/investors');
      setInvestors(data);
      const map = {};
      data.forEach(i => { if (i.meeting_status) map[i.id] = i.meeting_status; });
      setMeetingStatuses(map);
    } catch {
      toast.error('Failed to load investors');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSent = (investorId) => {
    setMeetingStatuses(s => ({ ...s, [investorId]: 'pending' }));
  };

  if (loading) return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {[1,2,3,4].map(i => <div key={i} className="skeleton h-40 rounded-xl" />)}
    </div>
  );

  if (!investors.length) return (
    <div className="text-center py-16 text-sm" style={{ color: 'var(--text-muted)' }}>
      No other verified investors yet.
    </div>
  );

  return (
    <>
      {meetingTarget && (
        <MeetingRequestModal
          investor={meetingTarget}
          onClose={() => setMeetingTarget(null)}
          onSent={() => handleSent(meetingTarget.id)}
        />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {investors.map(inv => {
          const ms = meetingStatuses[inv.id];
          return (
            <div key={inv.id} className="card p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="avatar w-10 h-10 text-sm font-bold flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily:"'Space Grotesk',sans-serif" }}>
                  {inv.name?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
                    {inv.name}
                  </p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {inv.firm || 'Independent'}
                  </p>
                </div>
                {inv.cumulative_score != null && (
                  <div className="ml-auto flex items-center gap-1 flex-shrink-0">
                    <Star className="w-3.5 h-3.5" style={{ fill: starColor(Math.round(inv.cumulative_score)), color: starColor(Math.round(inv.cumulative_score)) }} />
                    <span className="text-xs font-bold" style={{ color: starColor(Math.round(inv.cumulative_score)) }}>{inv.cumulative_score}</span>
                  </div>
                )}
              </div>

              {inv.investment_focus && (
                <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                  {inv.investment_focus}
                </p>
              )}

              {(inv.min_investment || inv.max_investment) && (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Ticket: ${Number(inv.min_investment || 0).toLocaleString()} — ${Number(inv.max_investment || 0).toLocaleString()}
                </p>
              )}

              <div className="flex items-center gap-2 mt-auto">
                <a href={`mailto:${inv.email}`}
                  className="btn-secondary flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg flex-shrink-0">
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
                {ms === 'pending' ? (
                  <span className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg flex-1 justify-center"
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}>
                    <Clock className="w-3.5 h-3.5" /> Request Pending
                  </span>
                ) : ms === 'accepted' ? (
                  <span className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg flex-1 justify-center"
                    style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}>
                    <Check className="w-3.5 h-3.5" /> Meeting Accepted
                  </span>
                ) : ms === 'declined' ? (
                  <span className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg flex-1 justify-center"
                    style={{ backgroundColor: '#fef2f2', color: '#dc2626' }}>
                    <X className="w-3.5 h-3.5" /> Declined
                  </span>
                ) : (
                  <button onClick={() => setMeetingTarget(inv)}
                    className="btn-primary flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg flex-1 justify-center">
                    <Video className="w-3.5 h-3.5" /> Request Meeting
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ── Meetings Tab ──────────────────────────────────────────────────
function MeetingsTab({ socket, myEmail }) {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading]   = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/community/investor-hub/meetings');
      setMeetings(data);
    } catch {
      toast.error('Failed to load meetings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // real-time: incoming request or accepted/declined
  useEffect(() => {
    if (!socket) return;
    const onRequest  = () => load();
    const onAccepted = () => load();
    const onDeclined = () => load();
    socket.on('community:meeting_request',  onRequest);
    socket.on('community:meeting_accepted', onAccepted);
    socket.on('community:meeting_declined', onDeclined);
    return () => {
      socket.off('community:meeting_request',  onRequest);
      socket.off('community:meeting_accepted', onAccepted);
      socket.off('community:meeting_declined', onDeclined);
    };
  }, [socket, load]);

  const respond = async (id, decision) => {
    try {
      const { data } = await api.patch(`/community/investor-hub/meetings/${id}/respond`, { decision });
      if (decision === 'accepted' && data.room_url) {
        toast.success('Meeting accepted! Opening video call…');
        window.open(data.room_url, '_blank');
      } else {
        toast('Meeting declined.');
      }
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const joinCall = (meeting) => {
    if (!meeting.daily_room_url) { toast.error('Room not ready'); return; }
    const url = meeting.my_token
      ? `${meeting.daily_room_url}?t=${meeting.my_token}`
      : meeting.daily_room_url;
    window.open(url, '_blank');
  };

  if (loading) return <div className="skeleton h-32 rounded-xl" />;
  if (!meetings.length) return (
    <div className="text-center py-16 text-sm" style={{ color: 'var(--text-muted)' }}>
      No meeting requests yet. Find an investor in the Investors tab to connect.
    </div>
  );

  const received = meetings.filter(m => m.direction === 'received' && m.status === 'pending');
  const rest     = meetings.filter(m => !(m.direction === 'received' && m.status === 'pending'));

  return (
    <div className="space-y-4">
      {received.length > 0 && (
        <div>
          <p className="text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            Pending Requests ({received.length})
          </p>
          <div className="space-y-3">
            {received.map(m => (
              <div key={m.id} className="card p-4" style={{ border: '2px solid var(--primary-100)' }}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <p className="text-sm font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
                      {m.other_name}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {m.other_firm} · {timeAgo(m.created_at)}
                    </p>
                  </div>
                  <span className="badge" style={{ backgroundColor:'var(--primary-100)', color:'var(--primary)' }}>
                    Incoming
                  </span>
                </div>
                {m.message && (
                  <p className="text-xs italic mb-3 px-3 py-2 rounded-lg"
                    style={{ backgroundColor:'var(--surface)', color:'var(--text-secondary)' }}>
                    "{m.message}"
                  </p>
                )}
                <div className="flex gap-2">
                  <button onClick={() => respond(m.id, 'declined')}
                    className="btn-secondary flex-1 py-2 rounded-lg text-xs flex items-center justify-center gap-1.5">
                    <X className="w-3.5 h-3.5" /> Decline
                  </button>
                  <button onClick={() => respond(m.id, 'accepted')}
                    className="btn-primary flex-1 py-2 rounded-lg text-xs flex items-center justify-center gap-1.5">
                    <Video className="w-3.5 h-3.5" /> Accept & Join Call
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {rest.length > 0 && (
        <div>
          {received.length > 0 && (
            <p className="text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
              All Meetings
            </p>
          )}
          <div className="space-y-3">
            {rest.map(m => (
              <div key={m.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
                        {m.other_name}
                      </p>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {m.direction === 'sent' ? '↑ You requested' : '↓ They requested'}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {m.other_firm} · {timeAgo(m.created_at)}
                    </p>
                    {m.other_email && (
                      <a href={`mailto:${m.other_email}`}
                        className="text-xs flex items-center gap-1 mt-1"
                        style={{ color: 'var(--primary)' }}>
                        <Mail className="w-3 h-3" /> {m.other_email}
                      </a>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    {m.status === 'pending' && (
                      <span className="badge badge-warning flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Pending
                      </span>
                    )}
                    {m.status === 'accepted' && (
                      <button onClick={() => joinCall(m)}
                        className="btn-primary text-xs py-1.5 px-3 rounded-lg flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5" /> Join Call
                      </button>
                    )}
                    {m.status === 'declined' && (
                      <span className="badge badge-error flex items-center gap-1">
                        <X className="w-3 h-3" /> Declined
                      </span>
                    )}
                  </div>
                </div>
                {m.message && (
                  <p className="text-xs italic mt-2 px-3 py-1.5 rounded-lg"
                    style={{ backgroundColor:'var(--surface)', color:'var(--text-secondary)' }}>
                    "{m.message}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Feed Tab ─────────────────────────────────────────────────────
function FeedTab({ socket }) {
  const [posts, setPosts]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/community/investor-hub/posts');
      setPosts(data);
    } catch {
      toast.error('Failed to load feed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleLike = async (postId) => {
    try {
      const { data } = await api.post(`/community/investor-hub/posts/${postId}/like`);
      setPosts(ps => ps.map(p => p.id === postId ? { ...p, liked: data.liked, likes: data.likes } : p));
    } catch { toast.error('Failed to like'); }
  };

  const handleDelete = async (postId) => {
    if (!confirm('Delete this post?')) return;
    try {
      await api.delete(`/community/investor-hub/posts/${postId}`);
      setPosts(ps => ps.filter(p => p.id !== postId));
      toast.success('Post deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleCreated = (post) => {
    setPosts(ps => [{ ...post, likes: 0, liked: false, comment_count: 0, is_mine: true }, ...ps]);
  };

  const handleSaved = (updated) => {
    setPosts(ps => ps.map(p => p.id === updated.id ? { ...p, ...updated } : p));
  };

  return (
    <>
      {showNew && <NewPostModal onClose={() => setShowNew(false)} onCreated={handleCreated} />}
      {editTarget && <EditPostModal post={editTarget} onClose={() => setEditTarget(null)} onSaved={handleSaved} />}

      <button onClick={() => setShowNew(true)}
        className="w-full mb-5 card p-4 flex items-center gap-3 text-left cursor-pointer hover:border-[var(--primary)] transition-colors"
        style={{ border: '1.5px dashed var(--border)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: 'var(--primary-100)' }}>
          <Plus className="w-4 h-4" style={{ color: 'var(--primary)' }} />
        </div>
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Share a deal flow insight, co-investment opportunity, or market trend…
        </span>
      </button>

      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="skeleton h-40 rounded-xl" />)}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-sm" style={{ color: 'var(--text-muted)' }}>
          No posts yet. Be the first to post in the Investor Hub.
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map(p => (
            <PostCard key={p.id} post={p}
              onLike={handleLike}
              onDelete={handleDelete}
              onEdit={setEditTarget}
            />
          ))}
        </div>
      )}
    </>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
const TABS = [
  { id: 'feed',      label: 'Feed',      icon: Rss },
  { id: 'investors', label: 'Investors', icon: Users },
  { id: 'meetings',  label: 'Meetings',  icon: Calendar },
];

export default function InvestorHubPage() {
  const { user, loading } = useAuth();
  const { socket }        = useSocket();
  const router            = useRouter();
  const [tab, setTab]     = useState('feed');
  const [verified, setVerified] = useState(null); // null=checking, true, false
  const [pendingMeetings, setPendingMeetings] = useState(0);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'investor') {
      toast.error('Investor Hub is for verified investors only.');
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || user.role !== 'investor') return;
    api.get('/investors/profile/me')
      .then(r => setVerified(r.data?.verification_status === 'verified'))
      .catch(() => setVerified(false));
  }, [user]);

  // badge for pending meeting requests
  useEffect(() => {
    if (!user) return;
    api.get('/community/investor-hub/meetings')
      .then(r => setPendingMeetings(r.data.filter(m => m.direction === 'received' && m.status === 'pending').length))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!socket) return;
    const onRequest = () => setPendingMeetings(n => n + 1);
    socket.on('community:meeting_request', onRequest);
    return () => socket.off('community:meeting_request', onRequest);
  }, [socket]);

  if (loading || !user || verified === null) return null;

  if (!verified) return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
          style={{ backgroundColor: 'var(--primary-50)' }}>
          <Lock className="w-8 h-8" style={{ color: 'var(--primary)' }} />
        </div>
        <h1 className="text-2xl font-bold mb-2" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
          Investor Hub
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          This space is private to verified investors. Complete your profile and wait for verification.
        </p>
        <button onClick={() => router.push('/profile')} className="btn-primary px-6 py-2.5 rounded-lg">
          Go to Profile
        </button>
      </main>
    </div>
  );

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'var(--primary-100)' }}>
            <Rss className="w-5 h-5" style={{ color: 'var(--primary)' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
              Investor Hub
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Private space for verified investors
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl" style={{ backgroundColor: 'var(--surface)' }}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => { setTab(id); if (id === 'meetings') setPendingMeetings(0); }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all relative"
              style={{
                backgroundColor: tab === id ? 'var(--card)' : 'transparent',
                color: tab === id ? 'var(--primary)' : 'var(--text-muted)',
                boxShadow: tab === id ? 'var(--shadow-sm)' : 'none',
              }}>
              <Icon className="w-4 h-4" />
              {label}
              {id === 'meetings' && pendingMeetings > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs font-bold flex items-center justify-center"
                  style={{ backgroundColor: 'var(--primary)', color: '#fff' }}>
                  {pendingMeetings}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'feed'      && <FeedTab socket={socket} />}
        {tab === 'investors' && <InvestorsTab />}
        {tab === 'meetings'  && <MeetingsTab socket={socket} myEmail={user?.email} />}
      </main>
    </div>
  );
}
