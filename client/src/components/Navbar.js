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
  MessageSquare, Search,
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

// Mobile bottom nav for newbies — short labels so 6 items fit in the pill
const newbieMobileNavLinks = [
  { href: '/dashboard',       label: 'Discover',  icon: LayoutDashboard },
  { href: '/become-investor', label: 'Investor',  icon: TrendingUp },
  { href: '/become-founder',  label: 'Founder',   icon: Lightbulb },
  { href: '/messages',        label: 'Messages',  icon: MessageCircle },
  { href: '/community',       label: 'Community', icon: Users },
  { href: '/profile',         label: 'Profile',   icon: User },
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
  const mobileNavLinks = user?.role === 'newbie' ? newbieMobileNavLinks : baseNavLinks;

  const roleLabel = { investor: 'Investor', startup: 'Startup', newbie: 'Newbie' };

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

      {/* ── Desktop: full-width top navbar (matches landing page style) ── */}
      <nav
        className="hidden md:flex fixed top-0 left-0 right-0 z-50 items-center justify-between px-8 border-b"
        style={{
          height: '64px',
          backgroundColor: 'var(--card)',
          borderColor: 'var(--border)',
        }}
      >
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center flex-shrink-0">
          <img src="/logo.svg" alt="StarTalk" style={{ height: '28px', width: 'auto', filter: 'var(--logo-filter)' }} />
        </Link>

        {/* Center nav links */}
        <div className="flex items-center gap-7">
          {navLinks.map(({ href, label }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="text-sm font-medium transition-colors whitespace-nowrap"
                style={{ color: active ? 'var(--primary)' : 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.color = 'var(--text-primary)'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.color = active ? 'var(--primary)' : 'var(--text-secondary)'; }}
              >
                {label}
              </Link>
            );
          })}

          {/* Alerts */}
          <Link
            href="/notifications"
            className="flex items-center gap-1.5 text-sm font-medium transition-colors whitespace-nowrap relative"
            style={{ color: pathname.startsWith('/notifications') ? 'var(--primary)' : 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}
            onMouseEnter={e => { if (!pathname.startsWith('/notifications')) e.currentTarget.style.color = 'var(--text-primary)'; }}
            onMouseLeave={e => { if (!pathname.startsWith('/notifications')) e.currentTarget.style.color = 'var(--text-secondary)'; }}
          >
            <div className="relative">
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span
                  className="absolute flex items-center justify-center font-bold text-white"
                  style={{ top: '-5px', right: '-6px', width: '13px', height: '13px', fontSize: '7px', borderRadius: '50%', backgroundColor: '#ef4444' }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>
            Alerts
          </Link>
        </div>

        {/* Right: theme + user */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <button onClick={toggle} className="btn-ghost p-2 rounded-full">
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Role pill — click to open dropdown */}
          <div ref={userMenuRef} className="relative">
            <button
              onClick={() => setShowUserMenu(v => !v)}
              className="flex items-center gap-1 transition-opacity hover:opacity-75"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '8px' }}
            >
              <span style={{
                fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                fontFamily: "'DM Sans', sans-serif",
                color: user?.role === 'investor' ? 'var(--gold)' : user?.role === 'startup' ? '#1E90FF' : '#22C55E',
              }}>
                {roleLabel[user?.role]}
              </span>
              <svg width="10" height="10" viewBox="0 0 10 10" style={{ color: 'var(--text-muted)', marginTop: '1px' }}>
                <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              </svg>
            </button>

            {showUserMenu && (
              <div
                style={{
                  position: 'fixed',
                  top: '68px',
                  right: '24px',
                  background: dropBg,
                  border: dropBorder,
                  boxShadow: dropShadow,
                  minWidth: '210px',
                  zIndex: 9999,
                  borderRadius: '16px',
                  overflow: 'hidden',
                }}
              >
                {/* Email header */}
                <div className="px-4 py-3" style={{ borderBottom: `1px solid ${dropDivider}` }}>
                  <p style={{ fontSize: '11px', color: dropText, opacity: 0.5, fontFamily: "'DM Sans', sans-serif", marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Signed in as
                  </p>
                  <p style={{ fontSize: '13px', fontWeight: 600, color: dropText, fontFamily: "'DM Sans', sans-serif", wordBreak: 'break-all' }}>
                    {user?.email}
                  </p>
                </div>
                <button
                  onClick={() => { router.push('/explore-startups'); setShowUserMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:opacity-80 transition-opacity"
                  style={{ color: dropText, fontFamily: "'DM Sans', sans-serif", border: 'none', cursor: 'pointer', background: 'none' }}
                >
                  <Search style={{ width: 14, height: 14, flexShrink: 0 }} /> Explore Startups
                </button>
                <button
                  onClick={() => { setShowContact(true); setShowUserMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:opacity-80 transition-opacity"
                  style={{ color: dropText, fontFamily: "'DM Sans', sans-serif", border: 'none', cursor: 'pointer', background: 'none', borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: dropDivider }}
                >
                  <Mail style={{ width: 14, height: 14, flexShrink: 0 }} /> Contact
                </button>
                <button
                  onClick={() => { handleLogout(); setShowUserMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:opacity-80 transition-opacity"
                  style={{ color: '#ef4444', fontFamily: "'DM Sans', sans-serif", cursor: 'pointer', background: 'none', border: 'none', borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: dropDivider }}
                >
                  <LogOut style={{ width: 14, height: 14, flexShrink: 0 }} /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Mobile: full-width top bar (matches landing page style) ── */}
      <div
        className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-5 border-b"
        style={{
          height: '56px',
          backgroundColor: 'var(--card)',
          borderColor: 'var(--border)',
        }}
      >
        <Link href="/dashboard" className="flex items-center">
          <img src="/logo.svg" alt="StarTalk" style={{ height: '24px', width: 'auto', filter: 'var(--logo-filter)' }} />
        </Link>
        <div className="flex items-center gap-1">
          <button onClick={toggle} className="btn-ghost p-2 rounded-full" aria-label="Toggle theme">
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link href="/search" className="btn-ghost p-2 rounded-full" aria-label="Search">
            <Search className="w-4 h-4" />
          </Link>
          <Link href="/notifications" className="relative btn-ghost p-2 rounded-full">
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span
                className="absolute flex items-center justify-center font-bold text-white"
                style={{ top: '4px', right: '4px', width: '13px', height: '13px', fontSize: '7px', borderRadius: '50%', backgroundColor: '#ef4444' }}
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
        {mobileNavLinks.map(({ href, label, icon: Icon }) => {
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
              <button onClick={() => { router.push('/explore-startups'); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{ color: dropText, fontFamily: "'DM Sans', sans-serif", background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <Search className="w-4 h-4 flex-shrink-0" /> Explore Startups
              </button>
              <button onClick={() => { setShowContact(true); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{ color: dropText, fontFamily: "'DM Sans', sans-serif", background: 'none', border: 'none', borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: dropDivider, cursor: 'pointer' }}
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
