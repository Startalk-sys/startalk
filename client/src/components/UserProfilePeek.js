'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, TrendingUp, Briefcase, Lightbulb, FileText, Heart, MessageCircle, ArrowRight, Send } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const roleLabel = { investor: 'Investor', startup: 'Founder', newbie: 'Newbie' };
const roleIcon  = { investor: TrendingUp, startup: Briefcase, newbie: Lightbulb };
const roleColor = { investor: '#D4A830', startup: '#3B6FF5', newbie: '#22C55E' };

function timeAgo(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(d).toLocaleDateString();
}

const communityLabel = { investor: 'Investor', startup: 'Startup', newbie: 'Newbie' };

export default function UserProfilePeek({ userId, name, photo, role, onClose, currentUserId }) {
  const router = useRouter();
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);

  const startChat = async () => {
    if (!userId) return;
    setChatLoading(true);
    try {
      const { data } = await api.post('/direct/start', { user_id: userId });
      onClose();
      router.push(`/messages/direct/${data.conversation_id}`);
    } catch {
      toast.error('Failed to open chat');
    } finally {
      setChatLoading(false);
    }
  };

  const Icon  = roleIcon[role]  || FileText;
  const color = roleColor[role] || 'var(--primary)';

  useEffect(() => {
    if (!userId) { setLoadingPosts(false); return; }
    api.get(`/community/user/${userId}/posts`)
      .then(r => setPosts(r.data))
      .catch(() => {})
      .finally(() => setLoadingPosts(false));
  }, [userId]);

  const goToPost = (post) => {
    onClose();
    router.push(`/community/${post.community}?tab=posts&highlight=${post.id}`);
  };

  return (
    <div
      className="fixed inset-0 z-[400] flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="absolute inset-0"
        style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
      />
      <div
        className="relative w-full sm:w-96 rounded-t-3xl sm:rounded-3xl flex flex-col max-h-[85vh]"
        style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', zIndex: 1 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 flex-shrink-0">
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            Profile
          </span>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 pb-6">
          {/* Avatar + name */}
          <div className="flex flex-col items-center gap-3 mb-5">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center overflow-hidden text-3xl font-bold flex-shrink-0"
              style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {photo
                ? <img src={photo} alt={name} className="w-full h-full object-cover" />
                : name?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="text-center">
              <p className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                {name || 'Unknown'}
              </p>
              {role && (
                <div
                  className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{ backgroundColor: `${color}18`, color }}
                >
                  <Icon className="w-3 h-3" />
                  {roleLabel[role] || role}
                </div>
              )}
            </div>
          </div>

          {/* Chat button */}
          {userId && userId !== currentUserId && (
            <button
              onClick={startChat}
              disabled={chatLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm mb-5 transition-all"
              style={{ backgroundColor: 'var(--primary)', color: '#fff', opacity: chatLoading ? 0.7 : 1 }}
            >
              {chatLoading
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <Send className="w-4 h-4" />}
              Send Message
            </button>
          )}

          {/* Posts section */}
          <div>
            <p
              className="text-xs font-semibold uppercase tracking-wide mb-3"
              style={{ color: 'var(--text-muted)' }}
            >
              Posts
            </p>

            {loadingPosts ? (
              <div className="space-y-2">
                {[1, 2].map(i => (
                  <div key={i} className="skeleton h-16 rounded-xl" />
                ))}
              </div>
            ) : posts.length === 0 ? (
              <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>
                No posts visible to you yet.
              </p>
            ) : (
              <div className="space-y-2">
                {posts.map(post => (
                  <button
                    key={post.id}
                    onClick={() => goToPost(post)}
                    className="w-full text-left rounded-xl p-3 transition-colors hover:bg-[var(--surface)] group"
                    style={{ border: '1px solid var(--border)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        {post.title && (
                          <p className="text-sm font-semibold truncate mb-0.5" style={{ color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                            {post.title}
                          </p>
                        )}
                        <p className="text-xs line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                          {post.body}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold capitalize"
                            style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}
                          >
                            {communityLabel[post.community] || post.community}
                          </span>
                          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {timeAgo(post.created_at)}
                          </span>
                          {post.likes > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              <Heart className="w-2.5 h-2.5" /> {post.likes}
                            </span>
                          )}
                          {post.comment_count > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              <MessageCircle className="w-2.5 h-2.5" /> {post.comment_count}
                            </span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--primary)' }} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
