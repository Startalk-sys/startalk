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
  const [isCompact, setIsCompact] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => {
    const check = () => setIsCompact(window.innerWidth < 1100);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const navLinks = user?.role === 'newbie' ? newbieNavLinks : baseNavLinks;

  const roleLabel = { investor: 'Investor', startup: 'Founder', newbie: 'Newbie' };

  /* ── Theme-aware pill tokens ── */
  const isDark = theme === 'dark';
  const pillBg     = isDark ? 'linear-gradient(135deg,#0E1E48 0%,#091525 100%)' : '#FFFFFF';
  const pillBorder = isDark ? '1px solid rgba(59,111,245,0.30)' : '1px solid #E2E6F0';
  const pillShadow = isDark
    ? '0 8px 40px rgba(46,95,217,0.22),0 1px 0 rgba(255,255,255,0.06) inset'
    : '0 4px 24px rgba(0,0,0,0.09),0 1px 0 rgba(255,255,255,0.9) inset';
  const linkColor  = isDark ? 'rgba(255,255,255,0.60)' : 'var(--text-secondary)';
  const activeBg   = isDark ? '#FFFFFF'          : 'var(--primary)';
  const activeTxt  = isDark ? '#091525'          : '#FFFFFF';
  const logoFilter = isDark ? 'brightness(0) invert(1)' : 'none';
  /* User pill — inverted from nav bg for contrast */
  const userPillBg  = isDark ? '#FFFFFF'          : 'var(--primary)';
  const userPillTxt = isDark ? '#091525'          : '#FFFFFF';
  /* Dropdown */
  const dropBg     = isDark ? 'linear-gradient(135deg,#0E1E48 0%,#091525 100%)' : '#FFFFFF';
  const dropBorder = isDark ? '1px solid rgba(59,111,245,0.28)' : '1px solid #E2E6F0';
  const dropShadow = isDark ? '0 16px 48px rgba(46,95,217,0.25)' : '0 8px 32px rgba(0,0,0,0.12)';
  const dropText   = isDark ? 'rgba(255,255,255,0.82)' : 'var(--text-primary)';
  const dropDivider= isDark ? 'rgba(59,111,245,0.18)' : 'var(--border)';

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
        className="hidden md:flex fixed z-50 items-center gap-2 px-2"
        style={{
          top: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'max-content',
          maxWidth: 'calc(100vw - 40px)',
          height: '52px',
          borderRadius: '999px',
          background: pillBg,
          border: pillBorder,
          boxShadow: pillShadow,
        }}
      >
        {/* Logo */}
        <Link
          href="/dashboard"
          className="flex items-center flex-shrink-0 transition-opacity hover:opacity-80"
          style={{ padding: '0 6px' }}
        >
          <img src="/logo.svg" alt="StarTalk" style={{ height: '28px', width: 'auto', filter: logoFilter }} />
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-0.5">
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                title={label}
                className="flex items-center gap-1.5 transition-all whitespace-nowrap"
                style={{
                  padding: isCompact ? '7px 9px' : '6px 11px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.055em',
                  fontFamily: "'DM Sans', sans-serif",
                  textTransform: 'uppercase',
                  color: active ? activeTxt : linkColor,
                  backgroundColor: active ? activeBg : 'transparent',
                }}
              >
                <Icon style={{ width: 13, height: 13, flexShrink: 0 }} />
                {!isCompact && label}
              </Link>
            );
          })}

          {/* Alerts */}
          <Link
            href="/notifications"
            title="Alerts"
            className="flex items-center gap-1.5 transition-all whitespace-nowrap"
            style={{
              padding: isCompact ? '7px 9px' : '6px 11px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.055em',
              fontFamily: "'DM Sans', sans-serif",
              textTransform: 'uppercase',
              color: pathname.startsWith('/notifications') ? activeTxt : linkColor,
              backgroundColor: pathname.startsWith('/notifications') ? activeBg : 'transparent',
            }}
          >
            <div className="relative flex-shrink-0">
              <Bell style={{ width: 13, height: 13 }} />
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
            {!isCompact && 'ALERTS'}
          </Link>
        </div>

        {/* Divider */}
        <div style={{ width: '1px', height: '22px', backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : '#E2E6F0', flexShrink: 0 }} />

        {/* Theme toggle — standalone, always visible */}
        <button
          onClick={toggle}
          title="Toggle theme"
          className="flex items-center justify-center flex-shrink-0 transition-all hover:opacity-80"
          style={{
            width: '32px', height: '32px',
            borderRadius: '50%',
            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'var(--surface)',
            border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid var(--border)',
            color: isDark ? 'rgba(255,255,255,0.75)' : 'var(--text-secondary)',
            cursor: 'pointer',
          }}
        >
          {isDark ? <Sun style={{ width: 13, height: 13 }} /> : <Moon style={{ width: 13, height: 13 }} />}
        </button>

        {/* User pill → dropdown */}
        <div ref={userMenuRef} className="relative flex-shrink-0">
          <button
            onClick={() => setShowUserMenu(v => !v)}
            className="flex items-center gap-2 transition-all hover:opacity-90"
            style={{
              height: '36px',
              padding: '0 14px 0 10px',
              borderRadius: '999px',
              backgroundColor: userPillBg,
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {/* Role label */}
            <span
              style={{
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                fontFamily: "'DM Sans', sans-serif",
                color: userPillTxt,
                opacity: isCompact ? 1 : 0.7,
                flexShrink: 0,
              }}
            >
              {roleLabel[user?.role] || user?.role}
            </span>
            {/* Dot divider + Email — hidden when compact */}
            {!isCompact && (
              <>
                <span style={{ width: '3px', height: '3px', borderRadius: '50%', backgroundColor: userPillTxt, opacity: 0.4, flexShrink: 0 }} />
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    fontFamily: "'DM Sans', sans-serif",
                    color: userPillTxt,
                  }}
                >
                  {user?.email}
                </span>
              </>
            )}
          </button>

          {showUserMenu && (
            <div
              className="absolute right-0 mt-2 rounded-2xl overflow-hidden"
              style={{
                background: dropBg,
                border: dropBorder,
                boxShadow: dropShadow,
                minWidth: '185px',
                zIndex: 100,
              }}
            >
              <button
                onClick={() => { setShowContact(true); setShowUserMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:opacity-80 transition-opacity"
                style={{ color: dropText, fontFamily: "'DM Sans', sans-serif", border: 'none', cursor: 'pointer', background: 'none' }}
              >
                <Mail style={{ width: 14, height: 14, flexShrink: 0 }} /> Contact Us
              </button>
              <button
                onClick={() => { handleLogout(); setShowUserMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:opacity-80 transition-opacity"
                style={{
                  color: '#ef4444',
                  fontFamily: "'DM Sans', sans-serif",
                  borderTop: `1px solid ${dropDivider}`,
                  cursor: 'pointer',
                  background: 'none',
                  border: 'none',
                  borderTopWidth: '1px',
                  borderTopStyle: 'solid',
                  borderTopColor: dropDivider,
                }}
              >
                <LogOut style={{ width: 14, height: 14, flexShrink: 0 }} /> Log out
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* ── Mobile: floating pill top bar ── */}
      <div
        className="md:hidden fixed z-50 flex items-center justify-between px-3"
        style={{
          top: '10px',
          left: '12px',
          right: '12px',
          height: '46px',
          borderRadius: '999px',
          background: pillBg,
          border: pillBorder,
          boxShadow: pillShadow,
        }}
      >
        <Link href="/dashboard" className="flex items-center">
          <img src="/logo.svg" alt="StarTalk" style={{ height: '24px', width: 'auto', filter: logoFilter }} />
        </Link>
        <div className="flex items-center gap-1">
          <button
            onClick={toggle}
            className="flex items-center justify-center"
            style={{
              width: '32px', height: '32px',
              borderRadius: '50%',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'var(--surface)',
              border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid var(--border)',
              color: isDark ? 'rgba(255,255,255,0.75)' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun style={{ width: 14, height: 14 }} /> : <Moon style={{ width: 14, height: 14 }} />}
          </button>
          <Link
            href="/notifications"
            className="relative flex items-center justify-center"
            style={{
              width: '32px', height: '32px',
              borderRadius: '50%',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'var(--surface)',
              border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid var(--border)',
              color: isDark ? 'rgba(255,255,255,0.75)' : 'var(--text-secondary)',
            }}
          >
            <Bell style={{ width: 15, height: 15 }} />
            {unreadCount > 0 && (
              <span
                className="absolute flex items-center justify-center font-bold text-white"
                style={{
                  top: '1px', right: '1px',
                  width: '13px', height: '13px',
                  fontSize: '7px',
                  borderRadius: '50%',
                  backgroundColor: '#ef4444',
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* ── Mobile: floating pill bottom nav ── */}
      <nav
        className="md:hidden fixed bottom-3 left-3 right-3 z-50 flex items-center justify-around px-2 rounded-full"
        style={{
          background: pillBg,
          border: pillBorder,
          height: '60px',
          boxShadow: pillShadow,
        }}
      >
        {navLinks.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          const activeIconColor = isDark ? '#FFFFFF' : '#FFFFFF';
          const inactiveIconColor = isDark ? 'rgba(255,255,255,0.50)' : 'var(--text-muted)';
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-0.5 flex-1 py-1.5"
            >
              <div
                className="flex items-center justify-center w-8 h-7 rounded-xl mb-0.5"
                style={{ backgroundColor: active ? (isDark ? 'rgba(255,255,255,0.14)' : 'var(--primary)') : 'transparent' }}
              >
                <Icon style={{ width: 17, height: 17, color: active ? activeIconColor : inactiveIconColor }} />
              </div>
              <span
                className="text-[9px] font-bold uppercase tracking-wide"
                style={{
                  color: active ? (isDark ? '#FFFFFF' : 'var(--primary)') : inactiveIconColor,
                  fontFamily: "'DM Sans', sans-serif",
                }}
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
              style={{ background: dropBg, border: dropBorder, minWidth: '168px', boxShadow: dropShadow }}
            >
              <button onClick={() => { setShowContact(true); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{ color: dropText, fontFamily: "'DM Sans', sans-serif", background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <Mail className="w-4 h-4 flex-shrink-0" /> Contact Us
              </button>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{ color: '#ef4444', fontFamily: "'DM Sans', sans-serif", borderTop: `1px solid ${dropDivider}`, background: 'none', border: 'none', borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: dropDivider, cursor: 'pointer' }}
              >
                <LogOut className="w-4 h-4 flex-shrink-0" /> Log out
              </button>
            </div>
          )}
          <button
            onClick={() => setShowMoreMenu((v) => !v)}
            className="flex flex-col items-center gap-0.5 w-full py-1.5"
          >
            <div
              className="flex items-center justify-center w-8 h-7 rounded-xl mb-0.5"
              style={{ backgroundColor: showMoreMenu ? (isDark ? 'rgba(255,255,255,0.14)' : 'var(--primary)') : 'transparent' }}
            >
              <MoreHorizontal style={{ width: 17, height: 17, color: showMoreMenu ? '#FFFFFF' : (isDark ? 'rgba(255,255,255,0.50)' : 'var(--text-muted)') }} />
            </div>
            <span className="text-[9px] font-bold uppercase tracking-wide"
              style={{ color: showMoreMenu ? (isDark ? '#FFFFFF' : 'var(--primary)') : (isDark ? 'rgba(255,255,255,0.50)' : 'var(--text-muted)'), fontFamily: "'DM Sans', sans-serif" }}>
              MORE
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
