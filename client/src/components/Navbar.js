'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useNotifications } from '@/context/NotificationsContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, GitMerge, MessageCircle, User,
  LogOut, Sun, Moon, Rocket, Bell, X, Video, Users,
  TrendingUp, Lightbulb, UserCheck, UserX, Mail, Send,
} from 'lucide-react';

const baseNavLinks = [
  { href: '/dashboard', label: 'Discover',   icon: LayoutDashboard },
  { href: '/matches',   label: 'Matches',    icon: GitMerge },
  { href: '/messages',  label: 'Messages',   icon: MessageCircle },
  { href: '/community', label: 'Community',  icon: Users },
  { href: '/profile',   label: 'Profile',    icon: User },
];

const newbieNavLinks = [
  { href: '/dashboard',          label: 'Discover',         icon: LayoutDashboard },
  { href: '/become-investor',    label: 'Become Investor',  icon: TrendingUp },
  { href: '/become-founder',     label: 'Become Founder',   icon: Lightbulb },
  { href: '/messages',           label: 'Messages',         icon: MessageCircle },
  { href: '/community',          label: 'Community',        icon: Users },
  { href: '/profile',            label: 'Profile',          icon: User },
];

// ── Notification panel ───────────────────────────────────────────
function NotificationPanel({ onClose, isMobile }) {
  const { notifications, markRead, markAllRead } = useNotifications();
  const router = useRouter();
  const [acting, setActing] = useState({});

  const handleClick = async (notif) => {
    if (!notif.read) await markRead(notif.id);
    if (notif.data?.session_id) { router.push(`/session/${notif.data.session_id}`); onClose(); }
    if (notif.data?.conversation_id) { router.push(`/messages/direct/${notif.data.conversation_id}`); onClose(); }
  };

  const handleAccept = async (e, notif) => {
    e.stopPropagation();
    if (acting[notif.id]) return;
    setActing((p) => ({ ...p, [notif.id]: 'accepting' }));
    try {
      const { data } = await api.post(`/newbies/connect/${notif.data.request_id}/accept`);
      await markRead(notif.id);
      toast.success('Connection accepted! You can now chat.');
      router.push(`/messages/direct/${data.conversation_id}`);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to accept');
      setActing((p) => ({ ...p, [notif.id]: null }));
    }
  };

  const handleDecline = async (e, notif) => {
    e.stopPropagation();
    if (acting[notif.id]) return;
    setActing((p) => ({ ...p, [notif.id]: 'declining' }));
    try {
      await api.post(`/newbies/connect/${notif.data.request_id}/decline`);
      await markRead(notif.id);
      toast('Connection request declined.');
    } catch {
      toast.error('Failed to decline');
    }
    setActing((p) => ({ ...p, [notif.id]: null }));
  };

  // Desktop: panel opens to the RIGHT of the sidebar (left-full)
  // Mobile: panel opens upward above the bottom bar (bottom-full)
  const panelPos = isMobile
    ? 'absolute bottom-full right-0 mb-2 w-80'
    : 'fixed left-[253px] top-auto w-80';

  return (
    <div
      className={`${panelPos} rounded-xl shadow-modal z-[200] overflow-hidden`}
      style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <span className="font-bold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
          Notifications
        </span>
        <div className="flex items-center gap-2">
          <button onClick={markAllRead} className="text-xs" style={{ color: 'var(--text-muted)' }}>Mark all read</button>
          <button onClick={onClose} className="btn-ghost p-1 rounded-lg"><X className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          No notifications yet
        </div>
      ) : (
        <div className="max-h-[400px] overflow-y-auto divide-y" style={{ borderColor: 'var(--divider)' }}>
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => handleClick(n)}
              className="w-full text-left px-4 py-3 transition-colors cursor-pointer"
              style={{ backgroundColor: n.read ? 'transparent' : 'var(--primary-50)' }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: 'var(--primary-100)' }}
                >
                  {n.type === 'connection_request' ? (
                    <UserCheck className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  ) : (
                    <Video className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold mb-0.5" style={{ color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {n.title}
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {n.body}
                  </p>
                  <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                  {/* Accept / Decline buttons for connection requests */}
                  {n.type === 'connection_request' && n.data?.request_id && !n.read && (
                    <div className="flex gap-2 mt-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleAccept(e, n)}
                        disabled={!!acting[n.id]}
                        className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all"
                        style={{ backgroundColor: 'var(--primary)', color: '#fff' }}
                      >
                        <UserCheck className="w-3 h-3" />
                        {acting[n.id] === 'accepting' ? 'Accepting…' : 'Accept'}
                      </button>
                      <button
                        onClick={(e) => handleDecline(e, n)}
                        disabled={!!acting[n.id]}
                        className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all"
                        style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                      >
                        <UserX className="w-3 h-3" />
                        {acting[n.id] === 'declining' ? 'Declining…' : 'Decline'}
                      </button>
                    </div>
                  )}
                </div>
                {!n.read && (
                  <div className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ backgroundColor: 'var(--primary)' }} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Contact Us Modal ─────────────────────────────────────────────
function ContactModal({ user, onClose }) {
  const [form, setForm] = useState({
    username: user?.email?.split('@')[0] || '',
    gmail: '',
    complaint: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.gmail.trim() || !form.complaint.trim()) {
      toast.error('Gmail and complaint are required');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/contact', form);
      toast.success('Message sent! We will get back to you soon.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary-100)' }}>
              <Mail className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            </div>
            <h2 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Contact Us
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Your Username
            </label>
            <input
              className="input w-full"
              placeholder="Your name or username"
              value={form.username}
              onChange={set('username')}
              maxLength={100}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Gmail Address *
            </label>
            <input
              type="email"
              className="input w-full"
              placeholder="yourname@gmail.com"
              value={form.gmail}
              onChange={set('gmail')}
              required
            />
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              We will reply to this address.
            </p>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Your Complaint / Message *
            </label>
            <textarea
              className="input w-full resize-none"
              style={{ height: '120px' }}
              placeholder="Describe your issue, feedback, or complaint in detail…"
              value={form.complaint}
              onChange={set('complaint')}
              maxLength={2000}
              required
            />
            <p className="text-xs text-right mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {form.complaint.length}/2000
            </p>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              {submitting
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <Send className="w-4 h-4" />}
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { unreadCount } = useNotifications();
  const { socket } = useSocket();
  const pathname = usePathname();
  const router = useRouter();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showContact, setShowContact] = useState(false);

  const navLinks = user?.role === 'newbie' ? newbieNavLinks : baseNavLinks;

  // Live toast for incoming connection requests
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => {
      if (notif.type !== 'connection_request') return;
      toast(
        (t) => (
          <div className="flex flex-col gap-2 min-w-[240px]">
            <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {notif.title}
            </p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{notif.body}</p>
            <div className="flex gap-2 mt-1">
              <button
                className="flex-1 py-1.5 rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--primary)' }}
                onClick={async () => {
                  toast.dismiss(t.id);
                  try {
                    const { data } = await api.post(`/newbies/connect/${notif.data.request_id}/accept`);
                    toast.success('Connection accepted!');
                    router.push(`/messages/direct/${data.conversation_id}`);
                  } catch (err) {
                    toast.error(err.response?.data?.error || 'Failed to accept');
                  }
                }}
              >
                Accept
              </button>
              <button
                className="flex-1 py-1.5 rounded-lg text-xs font-semibold"
                style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                onClick={() => toast.dismiss(t.id)}
              >
                Later
              </button>
            </div>
          </div>
        ),
        { duration: 10000, position: 'top-right' }
      );
    };
    socket.on('notification', handler);
    return () => socket.off('notification', handler);
  }, [socket, router]);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <>
      {showContact && <ContactModal user={user} onClose={() => setShowContact(false)} />}

      {/* ── Desktop: fixed left sidebar ── */}
      <aside
        className="hidden md:flex fixed top-0 left-0 h-full w-[245px] flex-col z-50 border-r"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        {/* Logo */}
        <div className="px-5 py-6 mb-2">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary)' }}>
              <Rocket className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}>
              StarTalk
            </span>
          </Link>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 space-y-1">
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link key={href} href={href} className={`nav-item ${active ? 'active' : ''}`}>
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span style={{ fontFamily: "'DM Sans', sans-serif" }}>{label}</span>
              </Link>
            );
          })}

          {/* Notifications bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifs((v) => !v)}
              className={`nav-item w-full ${showNotifs ? 'active' : ''}`}
            >
              <div className="relative">
                <Bell className="w-5 h-5 flex-shrink-0" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-white text-[9px] font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span style={{ fontFamily: "'DM Sans', sans-serif" }}>Notifications</span>
            </button>
            {showNotifs && <NotificationPanel onClose={() => setShowNotifs(false)} isMobile={false} />}
          </div>
        </nav>

        {/* Bottom actions */}
        <div className="px-3 pb-6 space-y-1">
          <div className="px-3 py-3 rounded-lg mb-1" style={{ backgroundColor: 'var(--surface)', borderRadius: '12px' }}>
            <p className="text-xs font-semibold mb-0.5 capitalize" style={{ color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
              {user?.role}
            </p>
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
              {user?.email}
            </p>
          </div>

          <button onClick={toggle} className="nav-item">
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <span style={{ fontFamily: "'DM Sans', sans-serif" }}>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>

          <button onClick={() => setShowContact(true)} className="nav-item">
            <Mail className="w-5 h-5" />
            <span style={{ fontFamily: "'DM Sans', sans-serif" }}>Contact Us</span>
          </button>

          <button onClick={handleLogout} className="nav-item">
            <LogOut className="w-5 h-5" />
            <span style={{ fontFamily: "'DM Sans', sans-serif" }}>Log out</span>
          </button>
        </div>
      </aside>

      {/* ── Mobile: fixed bottom nav ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t flex items-center justify-around px-2"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', height: '60px' }}
      >
        {navLinks.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href} className="flex flex-col items-center gap-0.5 px-3 py-1">
              <Icon className="w-5 h-5" style={{ color: active ? 'var(--primary)' : 'var(--text-muted)' }} />
              <span className="text-[10px] font-medium" style={{ color: active ? 'var(--primary)' : 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
                {label}
              </span>
            </Link>
          );
        })}

        {/* Mobile bell */}
        <button onClick={() => setShowNotifs((v) => !v)} className="flex flex-col items-center gap-0.5 px-3 py-1 relative">
          <div className="relative">
            <Bell className="w-5 h-5" style={{ color: unreadCount > 0 ? 'var(--primary)' : 'var(--text-muted)' }} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-white text-[9px] font-bold flex items-center justify-center"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>Alerts</span>
          {showNotifs && <NotificationPanel onClose={() => setShowNotifs(false)} isMobile={true} />}
        </button>

        <button onClick={toggle} className="flex flex-col items-center gap-0.5 px-3 py-1">
          {theme === 'dark'
            ? <Sun className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
            : <Moon className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
          }
          <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>Theme</span>
        </button>

        <button onClick={() => setShowContact(true)} className="flex flex-col items-center gap-0.5 px-3 py-1">
          <Mail className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
          <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>Contact</span>
        </button>

        <button onClick={handleLogout} className="flex flex-col items-center gap-0.5 px-3 py-1">
          <LogOut className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
          <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>Logout</span>
        </button>
      </nav>
    </>
  );
}
