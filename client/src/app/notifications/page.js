'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationsContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Bell, Heart, MessageCircle, Video, UserCheck, Users,
  CheckCheck, CheckCircle, ArrowLeft, Sparkles, UserPlus, X, Check,
} from 'lucide-react';
import Reveal from '@/components/Reveal';

function timeAgo(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60)    return 'just now';
  if (s < 3600)  return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(d).toLocaleDateString();
}

function notifIcon(type) {
  switch (type) {
    case 'community_like':    return { Icon: Heart,       bg: '#fef2f2', color: '#ef4444' };
    case 'community_comment': return { Icon: MessageCircle, bg: '#eff6ff', color: '#3b82f6' };
    case 'connection_request':
    case 'connect_request_investor': return { Icon: UserCheck, bg: '#f0fdf4', color: '#16a34a' };
    case 'connect_accepted':  return { Icon: CheckCircle, bg: '#f0fdf4', color: '#16a34a' };
    case 'connect_declined':  return { Icon: Bell,        bg: '#fef2f2', color: '#dc2626' };
    case 'session_invite':
    case 'session_started':   return { Icon: Video,       bg: '#eef2ff', color: '#6366f1' };
    case 'community_group':   return { Icon: Users,       bg: '#f0fdf4', color: '#059669' };
    default:                  return { Icon: Bell,        bg: 'var(--primary-100)', color: 'var(--primary)' };
  }
}

function GroupInvites() {
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/community/groups/invites/pending')
      .then(r => setInvites(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const respond = async (inviteId, action) => {
    try {
      await api.post(`/community/groups/invites/${inviteId}/${action}`);
      setInvites(prev => prev.filter(i => i.id !== inviteId));
      toast.success(action === 'accept' ? 'Joined group!' : 'Invite declined');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  if (loading) return null;
  if (invites.length === 0) return null;

  return (
    <div className="mb-6">
      <h2 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
        <UserPlus className="w-4 h-4" style={{ color: 'var(--primary)' }} /> Group Invites
      </h2>
      <div className="space-y-2">
        {invites.map(inv => (
          <div key={inv.id} className="rounded-2xl p-4 flex items-center gap-3"
            style={{ backgroundColor: 'var(--primary-50)', border: '1px solid var(--primary-100)' }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--primary-100)' }}>
              {inv.group_photo
                ? <img src={inv.group_photo} alt="" className="w-full h-full object-cover rounded-xl"/>
                : <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>{inv.group_name}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Invited by {inv.inviter_name}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button onClick={() => respond(inv.id, 'accept')}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--primary)', color: '#fff' }} title="Accept">
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => respond(inv.id, 'decline')}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }} title="Decline">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="divider my-4" />
    </div>
  );
}

export default function NotificationsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { notifications, markRead, markAllRead } = useNotifications();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return null;

  const handleClick = async (n) => {
    if (!n.read) await markRead(n.id);
    if (n.data?.session_id)            router.push(`/session/${n.data.session_id}`);
    else if (n.data?.conversation_id)  router.push(`/messages/direct/${n.data.conversation_id}`);
    else if (n.data?.post_id && n.data?.community)
      router.push(`/community/${n.data.community}?tab=posts&highlight=${n.data.post_id}`);
    else if (n.data?.group_id)         router.push(`/community/startup`);
    else if (n.data?.community)        router.push(`/community/${n.data.community}`);
  };

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.back()} className="btn-ghost p-2 rounded-full">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Notifications
            </h1>
            {unread > 0 && (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {unread} unread
              </p>
            )}
          </div>
          {unread > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
              style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </button>
          )}
        </div>

        <GroupInvites />

        {/* List */}
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'var(--surface)' }}>
              <Sparkles className="w-7 h-7" style={{ color: 'var(--text-muted)' }} />
            </div>
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>No notifications yet</p>
            <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
              You will see likes, comments, session invites, and more here.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n, i) => {
              const { Icon, bg, color } = notifIcon(n.type);
              return (
                <Reveal key={n.id} direction="up" delay={i * 40}>
                <button
                  key={n.id}
                  onClick={() => handleClick(n)}
                  className="w-full text-left rounded-2xl p-4 transition-colors flex items-start gap-3"
                  style={{
                    backgroundColor: n.read ? 'var(--card)' : 'var(--primary-50)',
                    border: `1px solid ${n.read ? 'var(--border)' : 'var(--primary-100)'}`,
                  }}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ backgroundColor: bg }}>
                    <Icon className="w-5 h-5" style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold leading-snug"
                      style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="text-xs mt-0.5 leading-relaxed line-clamp-2"
                        style={{ color: 'var(--text-secondary)' }}>
                        {n.body}
                      </p>
                    )}
                    <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
                      {timeAgo(n.created_at)}
                    </p>
                  </div>
                  {!n.read && (
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5"
                      style={{ backgroundColor: 'var(--primary)' }} />
                  )}
                </button>
                </Reveal>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
