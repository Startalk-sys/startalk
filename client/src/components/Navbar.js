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
  LogOut, Sun, Moon, Bell, X, Video, Users,
  TrendingUp, Lightbulb, UserCheck, UserX, Mail, Send, MoreHorizontal,
  MessageSquare,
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

// (NotificationPanel removed — notifications now live at /notifications)

/* ── StarTalk logo ───────────────────────────────────────────────── */
function StarTalkLogo({ size = 'md' }) {
  const h = size === 'sm' ? 22 : 30;
  return (
    <img
      src="/logo.svg"
      alt="StarTalk"
      style={{ display: 'block', height: `${h}px`, width: 'auto', filter: 'var(--logo-filter)' }}
    />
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
  const [showContact, setShowContact] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const navLinks = user?.role === 'newbie' ? newbieNavLinks : baseNavLinks;

  // Live toasts for all incoming notifications
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => {
      if (notif.type === 'connect_request_investor') {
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
                      const { data } = await api.post(`/connect-requests/${notif.data.connect_request_id}/accept`);
                      toast.success('Request accepted!');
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
                  onClick={async () => {
                    toast.dismiss(t.id);
                    try {
                      await api.post(`/connect-requests/${notif.data.connect_request_id}/decline`);
                    } catch {}
                  }}
                >
                  Decline
                </button>
              </div>
            </div>
          ),
          { duration: 15000, position: 'top-right' }
        );
      } else if (notif.type === 'connection_request') {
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
      } else {
        // Skip message toasts if the user is already in that chat
        if (notif.type === 'direct_message' && pathname === `/messages/direct/${notif.data?.conversation_id}`) return;
        if (notif.type === 'group_message' && pathname === `/community/group/${notif.data?.group_id}`) return;

        const Icon = (notif.type === 'direct_message' || notif.type === 'group_message')
          ? MessageSquare
          : Bell;
        const dest = notif.type === 'direct_message'
          ? `/messages/direct/${notif.data?.conversation_id}`
          : notif.type === 'group_message'
            ? `/community/group/${notif.data?.group_id}`
            : notif.data?.session_id
              ? `/session/${notif.data.session_id}`
              : notif.data?.community
                ? `/community/${notif.data.community}`
                : '/notifications';

        toast(
          (t) => (
            <div
              className="flex items-start gap-3 min-w-[240px] cursor-pointer"
              onClick={() => { toast.dismiss(t.id); router.push(dest); }}
            >
              <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: 'var(--primary)' }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold leading-snug" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {notif.title}
                </p>
                {notif.body && (
                  <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {notif.body}
                  </p>
                )}
              </div>
            </div>
          ),
          { duration: 5000, position: 'top-right' }
        );
      }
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

      {/* ── Desktop: floating pill navbar ── */}
      <nav
        className="hidden md:flex fixed z-50 items-center gap-1.5 px-2"
        style={{
          top: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 48px)',
          maxWidth: '860px',
          height: '52px',
          borderRadius: '999px',
          background: 'linear-gradient(135deg, #0E1E48 0%, #091525 100%)',
          border: '1px solid rgba(59,111,245,0.28)',
          boxShadow: '0 8px 40px rgba(46,95,217,0.22), 0 1px 0 rgba(255,255,255,0.06) inset',
        }}
      >
        {/* Logo circle */}
        <Link
          href="/dashboard"
          className="flex items-center justify-center flex-shrink-0 transition-opacity hover:opacity-80"
          style={{
            width: '36px', height: '36px',
            borderRadius: '50%',
            backgroundColor: 'rgba(59,111,245,0.20)',
            border: '1px solid rgba(59,111,245,0.35)',
          }}
        >
          {/* Force white logo on the always-dark pill */}
          <img src="/logo.svg" alt="StarTalk" style={{ height: '20px', width: 'auto', filter: 'brightness(0) invert(1)' }} />
        </Link>

        {/* Center nav links — flex-1 so they take remaining space evenly */}
        <div className="flex items-center gap-0.5 flex-1 justify-center overflow-hidden">
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1 transition-all flex-shrink-0"
                style={{
                  padding: '6px 10px',
                  borderRadius: '999px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  fontFamily: "'DM Sans', sans-serif",
                  textTransform: 'uppercase',
                  color: active ? '#0E1E48' : 'rgba(255,255,255,0.62)',
                  backgroundColor: active ? '#FFFFFF' : 'transparent',
                  whiteSpace: 'nowrap',
                }}
              >
                <Icon style={{ width: 12, height: 12, flexShrink: 0 }} />
                {label}
              </Link>
            );
          })}

          {/* Alerts */}
          <Link
            href="/notifications"
            className="flex items-center gap-1 transition-all flex-shrink-0"
            style={{
              padding: '6px 10px',
              borderRadius: '999px',
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              fontFamily: "'DM Sans', sans-serif",
              textTransform: 'uppercase',
              color: pathname.startsWith('/notifications') ? '#0E1E48' : 'rgba(255,255,255,0.62)',
              backgroundColor: pathname.startsWith('/notifications') ? '#FFFFFF' : 'transparent',
              whiteSpace: 'nowrap',
            }}
          >
            <div className="relative flex-shrink-0">
              <Bell style={{ width: 12, height: 12 }} />
              {unreadCount > 0 && (
                <span
                  className="absolute flex items-center justify-center font-bold"
                  style={{
                    top: '-4px', right: '-5px',
                    width: '12px', height: '12px',
                    fontSize: '7px',
                    borderRadius: '50%',
                    backgroundColor: '#ef4444',
                    color: '#fff',
                  }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>
            ALERTS
          </Link>
        </div>

        {/* Right: single user pill button → dropdown (theme / contact / logout inside) */}
        <div ref={userMenuRef} className="relative flex-shrink-0">
          <button
            onClick={() => setShowUserMenu(v => !v)}
            className="flex items-center gap-1.5 transition-opacity hover:opacity-90"
            style={{
              height: '34px',
              padding: '0 14px',
              borderRadius: '999px',
              backgroundColor: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              maxWidth: '190px',
            }}
          >
            <span
              style={{
                fontSize: '9px',
                fontWeight: 900,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                fontFamily: "'DM Sans', sans-serif",
                color: '#fff',
                backgroundColor: 'var(--primary)',
                padding: '2px 6px',
                borderRadius: '999px',
                flexShrink: 0,
              }}
            >
              {user?.role?.slice(0, 3)}
            </span>
            <span
              className="truncate"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                color: '#0E1E48',
                maxWidth: '120px',
              }}
            >
              {user?.email}
            </span>
          </button>

          {showUserMenu && (
            <div
              className="absolute right-0 mt-2 rounded-2xl overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #0E1E48 0%, #091525 100%)',
                border: '1px solid rgba(59,111,245,0.28)',
                boxShadow: '0 16px 48px rgba(46,95,217,0.25)',
                minWidth: '190px',
                zIndex: 100,
              }}
            >
              {/* Theme row */}
              <button
                onClick={() => { toggle(); setShowUserMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{ color: 'rgba(255,255,255,0.82)', fontFamily: "'DM Sans', sans-serif", border: 'none', cursor: 'pointer', background: 'none' }}
              >
                {theme === 'dark'
                  ? <Sun style={{ width: 14, height: 14, flexShrink: 0 }} />
                  : <Moon style={{ width: 14, height: 14, flexShrink: 0 }} />}
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
              {/* Contact row */}
              <button
                onClick={() => { setShowContact(true); setShowUserMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{
                  color: 'rgba(255,255,255,0.82)',
                  fontFamily: "'DM Sans', sans-serif",
                  border: 'none',
                  borderTop: '1px solid rgba(59,111,245,0.20)',
                  cursor: 'pointer',
                  background: 'none',
                }}
              >
                <Mail style={{ width: 14, height: 14, flexShrink: 0 }} /> Contact Us
              </button>
              {/* Logout row */}
              <button
                onClick={() => { handleLogout(); setShowUserMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{
                  color: '#ef4444',
                  fontFamily: "'DM Sans', sans-serif",
                  border: 'none',
                  borderTop: '1px solid rgba(59,111,245,0.20)',
                  cursor: 'pointer',
                  background: 'none',
                }}
              >
                <LogOut style={{ width: 14, height: 14, flexShrink: 0 }} /> Log out
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* ── Mobile: slim top branding bar ── */}
      <div
        className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 border-b"
        style={{
          height: '48px',
          backgroundColor: 'var(--card)',
          borderColor: 'var(--border)',
        }}
      >
        <Link href="/dashboard">
          <StarTalkLogo size="sm" />
        </Link>
        <div className="flex items-center gap-1">
          <button
            onClick={toggle}
            className="p-2 rounded-full"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} /> : <Moon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />}
          </button>
          <Link
            href="/notifications"
            className="relative p-2 rounded-full"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span
                className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full text-white text-[8px] font-bold flex items-center justify-center"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* ── Mobile: floating pill bottom nav (matches the crypto wallet photo) ── */}
      <nav
        className="md:hidden fixed bottom-3 left-3 right-3 z-50 flex items-center justify-around px-1 rounded-2xl"
        style={{
          backgroundColor: 'var(--nav-bg)',
          border: '1px solid var(--border)',
          height: '62px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
        }}
      >
        {navLinks.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-0.5 flex-1 py-2"
            >
              <div
                className="flex items-center justify-center w-8 h-7 rounded-lg mb-0.5"
                style={{ backgroundColor: active ? 'var(--primary-50)' : 'transparent' }}
              >
                <Icon className="w-[18px] h-[18px]" style={{ color: active ? 'var(--primary)' : 'var(--text-muted)' }} />
              </div>
              <span
                className="text-[9px] font-semibold"
                style={{ color: active ? 'var(--primary)' : 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}
              >
                {label}
              </span>
            </Link>
          );
        })}

        {/* More menu */}
        <div className="relative flex-1 flex flex-col items-center">
          {showMoreMenu && (
            <div
              className="absolute bottom-full right-0 mb-2 rounded-2xl overflow-hidden"
              style={{ backgroundColor: 'var(--nav-bg)', border: '1px solid var(--border)', minWidth: '168px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
            >
              <button onClick={() => { toggle(); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 flex-shrink-0" /> : <Moon className="w-4 h-4 flex-shrink-0" />}
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
              <button onClick={() => { setShowContact(true); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm border-t"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif", borderColor: 'var(--border)' }}
              >
                <Mail className="w-4 h-4 flex-shrink-0" /> Contact Us
              </button>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm border-t"
                style={{ color: '#ef4444', fontFamily: "'DM Sans', sans-serif", borderColor: 'var(--border)' }}
              >
                <LogOut className="w-4 h-4 flex-shrink-0" /> Log out
              </button>
            </div>
          )}
          <button
            onClick={() => setShowMoreMenu((v) => !v)}
            className="flex flex-col items-center gap-0.5 w-full py-2"
          >
            <div
              className="flex items-center justify-center w-8 h-7 rounded-lg mb-0.5"
              style={{ backgroundColor: showMoreMenu ? 'var(--primary-50)' : 'transparent' }}
            >
              <MoreHorizontal className="w-[18px] h-[18px]" style={{ color: showMoreMenu ? 'var(--primary)' : 'var(--text-muted)' }} />
            </div>
            <span className="text-[9px] font-semibold" style={{ color: showMoreMenu ? 'var(--primary)' : 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
