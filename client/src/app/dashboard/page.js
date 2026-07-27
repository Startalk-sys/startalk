'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import {
  Search, Briefcase, DollarSign, Heart, Video, X,
  ShieldCheck, Clock, Edit2, CheckCircle,
  User, ShieldX, Bell, Star, MessageSquare, Users,
  Send, TrendingUp, Lightbulb, PhoneCall, Handshake,
  CheckCircle2, XCircle, Rocket, MapPin, Globe, ArrowRight, MessageCircle,
} from 'lucide-react';
import { useNotifications } from '@/context/NotificationsContext';

const PHASES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function starColor(r) {
  if (r <= 2) return '#EF4444';
  if (r === 3) return '#EAB308';
  return '#22C55E';
}

function StarDisplay({ value, max = 5 }) {
  const color = value ? starColor(Math.round(value)) : 'var(--border)';
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star key={i} className="w-3.5 h-3.5"
          style={{ fill: i < value ? color : 'transparent', color: i < value ? color : 'var(--border)' }} />
      ))}
    </div>
  );
}

/* ── CSS injected once ──────────────────────────────────────────── */
const STYLES = `
@keyframes liveBlip { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(.85)} }
@keyframes videoRing { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.18);opacity:0.7} }
@keyframes scanGlass { 0%{transform:translateX(0) rotate(0deg)} 30%{transform:translateX(3px) rotate(8deg)} 60%{transform:translateX(-2px) rotate(-5deg)} 100%{transform:translateX(0) rotate(0deg)} }
@keyframes communityPulse { 0%,100%{transform:scale(1)} 30%{transform:scale(1.18)} 60%{transform:scale(0.92)} }
@keyframes cardFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3px)} }
@keyframes fadeSlideUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
@keyframes shimmer { 0%{background-position:-400px 0} 100%{background-position:400px 0} }

.skeleton-anim { background:linear-gradient(90deg,var(--surface) 25%,var(--border) 50%,var(--surface) 75%); background-size:400px 100%; animation:shimmer 1.4s infinite; }
.founder-card { transition:transform 0.22s cubic-bezier(.34,1.56,.64,1), box-shadow 0.22s ease; }
.founder-card:hover { transform:translateY(-5px) scale(1.015); }
.scan-icon { animation:scanGlass 0.6s ease-in-out infinite; }
.modal-enter { animation:fadeSlideUp 0.25s ease; }
`;

/* ── Contextual next-step hint ───────────────────────────────────── */
function NextStepHint({ user, myProfile, profileLoading }) {
  if (profileLoading) return null;

  let icon = null;
  let text = '';
  let accent = 'var(--primary)';
  let accentBg = 'var(--primary-50)';

  if (user.role === 'investor') {
    const status = myProfile?.verification_status;
    if (!myProfile) {
      icon = <Edit2 className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'Complete your investor profile to apply for verification and start pitch sessions.';
    } else if (status === 'pending_verification') {
      icon = <Clock className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'Your verification is under review — our team will get back to you within 24 hours.';
      accent = '#D97706'; accentBg = 'rgba(245,158,11,0.08)';
    } else if (status === 'verified') {
      icon = <Video className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'Start a pitch session to review founders and mark the ones you\'re interested in.';
      accent = '#16A34A'; accentBg = 'rgba(34,197,94,0.08)';
    } else if (status === 'rejected') {
      icon = <Edit2 className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'Your verification was rejected. Update your profile and resubmit.';
      accent = '#DC2626'; accentBg = 'rgba(239,68,68,0.08)';
    }
  } else if (user.role === 'startup') {
    const score = myProfile?.completeness_score || 0;
    if (!myProfile || score < 50) {
      icon = <Edit2 className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'Add a pitch summary and funding goal to your profile to get matched with investors.';
    } else if (score < 80) {
      icon = <TrendingUp className="w-3.5 h-3.5 flex-shrink-0" />;
      text = `Your profile is ${score}% complete — add a pitch video to reach investors faster.`;
      accent = '#D97706'; accentBg = 'rgba(245,158,11,0.08)';
    } else {
      icon = <Video className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'Your profile looks great! Investors can now find and pitch you in 120-second sessions.';
      accent = '#16A34A'; accentBg = 'rgba(34,197,94,0.08)';
    }
  } else if (user.role === 'newbie') {
    const aspiration = myProfile?.aspiration;
    if (aspiration === 'investor') {
      icon = <TrendingUp className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'You\'re on your way to becoming an investor. Explore the Investor Community to get started.';
    } else if (aspiration === 'startup') {
      icon = <Lightbulb className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'You\'re building toward a startup. Join the Startup Community to connect with active founders.';
    } else {
      icon = <Users className="w-3.5 h-3.5 flex-shrink-0" />;
      text = 'Set your goal in your profile — become an investor or build a startup.';
    }
  }

  if (!text) return null;

  return (
    <div className="mb-5 flex items-center gap-3 px-4 py-2.5 rounded-xl"
      style={{ backgroundColor: accentBg, border: `1px solid ${accent}25`, color: accent }}>
      {icon}
      <p className="text-xs leading-snug" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
        {text}
      </p>
    </div>
  );
}

/* ── Profile Card ────────────────────────────────────────────────── */
function ProfileCard({ user, myProfile, onEdit }) {
  const isInvestor = user.role === 'investor';
  const status = myProfile?.verification_status;
  const initial = myProfile?.name?.[0]?.toUpperCase();
  const score = myProfile?.cumulative_score;
  const roleColor = isInvestor ? '#D4A830' : user.role === 'startup' ? '#6366F1' : '#22C55E';
  const roleBg   = isInvestor ? 'rgba(212,168,48,0.08)' : user.role === 'startup' ? 'rgba(99,102,241,0.08)' : 'rgba(34,197,94,0.08)';

  return (
    <div className="rounded-2xl mb-5 overflow-hidden"
      style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
      <div className="px-5 py-5 flex items-center gap-4">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${roleBg} 0%, var(--surface) 100%)`,
              border: `2px solid ${roleColor}30`,
              color: roleColor,
              fontFamily: "'Space Grotesk', sans-serif",
            }}>
            {(myProfile?.photo_url || myProfile?.avatar_url)
              ? <img src={myProfile.photo_url || myProfile.avatar_url} alt={myProfile.name} className="w-full h-full object-cover" />
              : (initial || <User className="w-6 h-6" />)}
          </div>
          {isInvestor && status === 'verified' && (
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
              style={{ background: '#16a34a', border: '2px solid var(--card)' }}>
              <ShieldCheck className="w-2.5 h-2.5 text-white" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>
            {greeting()}
          </p>
          <p className="font-extrabold text-lg leading-tight truncate"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            {myProfile?.name || user.email}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{ backgroundColor: roleBg, color: roleColor, border: `1px solid ${roleColor}25` }}>
              {isInvestor ? <ShieldCheck className="w-2.5 h-2.5" /> : user.role === 'startup' ? <Rocket className="w-2.5 h-2.5" /> : <Lightbulb className="w-2.5 h-2.5" />}
              {isInvestor ? 'Investor' : user.role === 'startup' ? 'Founder' : 'Newbie'}
            </span>
            {isInvestor && status === 'verified' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold" style={{ backgroundColor: 'rgba(22,163,74,0.12)', color: '#16a34a' }}>
                <CheckCircle className="w-2.5 h-2.5" /> Verified
              </span>
            )}
            {isInvestor && status === 'pending_verification' && (
              <span className="badge badge-warning inline-flex items-center gap-1 text-[10px]">
                <Clock className="w-2.5 h-2.5" /> Pending review
              </span>
            )}
            {score != null && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold"
                style={{ color: starColor(score <= 40 ? 1 : score <= 60 ? 3 : 5) }}>
                <Star className="w-2.5 h-2.5" style={{ fill: 'currentColor' }} />
                {score}/100
                <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({myProfile.total_reviews})</span>
              </span>
            )}
            {!isInvestor && user.role === 'startup' && myProfile && (
              <div className="flex items-center gap-1.5">
                <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border)' }}>
                  <div className="h-full rounded-full transition-all"
                    style={{
                      width: `${myProfile.completeness_score || 0}%`,
                      backgroundColor: (myProfile.completeness_score || 0) >= 80 ? '#22C55E' : (myProfile.completeness_score || 0) >= 50 ? '#F59E0B' : '#6366F1',
                    }} />
                </div>
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{myProfile.completeness_score || 0}%</span>
              </div>
            )}
          </div>
        </div>

        <button onClick={onEdit}
          className="flex-shrink-0 p-2.5 rounded-xl transition-colors"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
          onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--border)'}
          onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--surface)'}>
          <Edit2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom info strip */}
      {(myProfile?.firm || myProfile?.industry) && (
        <div className="px-5 pb-4 flex items-center gap-1.5">
          <MapPin className="w-3 h-3 flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
          <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
            {myProfile.firm || myProfile.industry}
          </p>
        </div>
      )}
    </div>
  );
}

/* ── Quick action buttons ────────────────────────────────────────── */
function QuickActions({ onStartSession, onCommunity, showSession }) {
  return (
    <div className={`grid gap-3 mb-6 ${showSession ? 'grid-cols-2' : 'grid-cols-1'}`}>
      {showSession && (
        <button
          onClick={onStartSession}
          className="relative transition-all"
          style={{
            background: 'linear-gradient(135deg, #1a2a5e 0%, #1e3a8a 50%, #1d3272 100%)',
            color: '#fff',
            boxShadow: '0 2px 12px rgba(30,58,138,0.35)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px',
            padding: '14px 12px',
          }}
          onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 20px rgba(30,58,138,0.55)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
          onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(30,58,138,0.35)'; e.currentTarget.style.transform = 'translateY(0)'; }}>

          {/* Mobile layout: icon + dot centered, text below */}
          <span className="flex sm:hidden flex-col items-center gap-2">
            <span className="relative flex items-center gap-1.5">
              {/* Live dot */}
              <span className="relative flex h-2 w-2 flex-shrink-0">
                <span className="absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ backgroundColor: '#4ADE80', animation: 'liveBlip 1.4s ease-in-out infinite' }} />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: '#22C55E' }} />
              </span>
              {/* Video icon */}
              <span className="relative w-8 h-8 flex items-center justify-center">
                <span className="absolute inset-0 rounded-xl"
                  style={{ backgroundColor: 'rgba(255,255,255,0.18)', animation: 'videoRing 1.8s ease-in-out infinite' }} />
                <span className="relative w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
                  <Video className="w-4 h-4 text-white" />
                </span>
              </span>
            </span>
            <span className="text-xs font-bold leading-tight text-center"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              Start a Pitch Session
            </span>
          </span>

          {/* Desktop layout: horizontal pill */}
          <span className="hidden sm:flex items-center gap-3">
            <span className="relative flex h-2 w-2 flex-shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: '#4ADE80', animation: 'liveBlip 1.4s ease-in-out infinite' }} />
              <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: '#22C55E' }} />
            </span>
            <span className="relative w-7 h-7 flex-shrink-0 flex items-center justify-center">
              <span className="absolute inset-0 rounded-xl"
                style={{ backgroundColor: 'rgba(255,255,255,0.18)', animation: 'videoRing 1.8s ease-in-out infinite' }} />
              <span className="relative w-7 h-7 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
                <Video className="w-3.5 h-3.5 text-white" />
              </span>
            </span>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.01em', fontSize: '14px', fontWeight: 600 }}>
              Start a Pitch Session
            </span>
          </span>
        </button>
      )}

      <button
        onClick={onCommunity}
        className="transition-all"
        style={{
          backgroundColor: 'rgba(34,197,94,0.08)',
          color: '#16A34A',
          border: '1px solid rgba(34,197,94,0.2)',
          boxShadow: '0 2px 8px rgba(34,197,94,0.1)',
          borderRadius: '16px',
          padding: '14px 12px',
        }}
        onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(34,197,94,0.14)'; e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(34,197,94,0.2)'; }}
        onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(34,197,94,0.08)'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(34,197,94,0.1)'; }}>

        {/* Mobile layout: icon centered, text below */}
        <span className="flex sm:hidden flex-col items-center gap-2">
          <span className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'rgba(34,197,94,0.15)', animation: 'communityPulse 2.2s ease-in-out infinite' }}>
            <Users className="w-4 h-4" style={{ color: '#16A34A' }} />
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <span className="text-xs font-bold leading-tight text-center"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#16A34A' }}>
              Join a Community
            </span>
            <span className="text-[10px] font-normal leading-tight text-center"
              style={{ color: 'rgba(22,163,74,0.65)' }}>
              Chat, share &amp; connect
            </span>
          </span>
        </span>

        {/* Desktop layout: horizontal pill */}
        <span className="hidden sm:flex items-center gap-3">
          <span className="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'rgba(34,197,94,0.15)', animation: 'communityPulse 2.2s ease-in-out infinite' }}>
            <Users className="w-3.5 h-3.5" style={{ color: '#16A34A' }} />
          </span>
          <span className="flex flex-col items-start">
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', fontWeight: 600 }}>
              Join a Community
            </span>
            <span style={{ fontSize: '10px', color: 'rgba(22,163,74,0.75)', lineHeight: 1.3 }}>
              Chat, share posts &amp; connect with founders, investors &amp; newbies
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}

/* ── Founder detail modal ────────────────────────────────────────── */
function FounderModal({ founder, onClose, onInterest, alreadyInterested }) {
  const phaseColors = {
    'Idea':            { bg: 'rgba(99,102,241,0.1)',  color: '#6366F1', border: 'rgba(99,102,241,0.2)'  },
    'Building':        { bg: 'rgba(245,158,11,0.1)',  color: '#D97706', border: 'rgba(245,158,11,0.2)'  },
    'Ready to Launch': { bg: 'rgba(34,197,94,0.1)',   color: '#16A34A', border: 'rgba(34,197,94,0.2)'   },
    'Scaling':         { bg: 'rgba(236,72,153,0.1)',  color: '#DB2777', border: 'rgba(236,72,153,0.2)'  },
  };
  const ps = phaseColors[founder.current_phase] || phaseColors['Idea'];

  return (
    <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        className="modal-enter w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl flex flex-col"
        style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', maxHeight: '88vh' }}>

        {/* Header — fixed, does not scroll */}
        <div className="relative px-5 pt-5 pb-8 flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', borderRadius: 'inherit inherit 0 0' }}>
          <button onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff' }}>
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-4 pr-10">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#6366F1,#4f46e5)', color: '#fff', fontFamily: "'Space Grotesk',sans-serif" }}>
              {founder.name?.[0]?.toUpperCase() || <User className="w-6 h-6" />}
            </div>
            <div className="min-w-0">
              <p className="text-white font-extrabold text-lg leading-tight truncate"
                style={{ fontFamily: "'Space Grotesk',sans-serif" }}>
                {founder.name || 'Unnamed Founder'}
              </p>
              <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>
                {founder.industry || 'Startup'}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 pt-4 pb-5" style={{ overscrollBehavior: 'contain' }}>
          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-5">
            {founder.current_phase && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{ backgroundColor: ps.bg, color: ps.color, border: `1px solid ${ps.border}` }}>
                <Briefcase className="w-3 h-3" /> {founder.current_phase}
              </span>
            )}
            {founder.funding_goal && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{ backgroundColor: 'rgba(212,168,48,0.1)', color: '#D4A830', border: '1px solid rgba(212,168,48,0.2)' }}>
                <DollarSign className="w-3 h-3" /> ${Number(founder.funding_goal).toLocaleString()}
              </span>
            )}
          </div>

          {/* About */}
          {(founder.one_line_description || founder.bio) && (
            <div className="mb-5 p-4 rounded-2xl" style={{ backgroundColor: 'var(--surface)' }}>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>About</p>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {founder.one_line_description || founder.bio}
              </p>
            </div>
          )}

          {/* Action */}
          <button
            onClick={() => { onInterest(founder.id); onClose(); }}
            disabled={alreadyInterested}
            className="w-full py-3.5 rounded-2xl flex items-center justify-center gap-2.5 font-bold text-sm transition-all"
            style={{
              background: alreadyInterested ? 'var(--surface)' : 'linear-gradient(135deg, #1e3a8a 0%, #1d3272 100%)',
              color: alreadyInterested ? 'var(--text-muted)' : '#fff',
              border: alreadyInterested ? '1px solid var(--border)' : 'none',
              boxShadow: alreadyInterested ? 'none' : '0 4px 14px rgba(30,58,138,0.35)',
            }}>
            <Heart className="w-4 h-4" style={{ fill: alreadyInterested ? 'var(--text-muted)' : '#fff' }} />
            {alreadyInterested ? 'Interest Already Sent' : 'Express Interest'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Discover founders section ────────────────────────────────────── */
function DiscoverFounders({ items, fetching, interested, onInterest }) {
  const [search, setSearch] = useState('');
  const [scanning, setScanning] = useState(false);
  const [chattingId, setChattingId] = useState(null);
  const scanTimeout = useRef(null);
  const router = useRouter();

  const handleChat = async (founder) => {
    if (!founder.user_id) return toast.error('Cannot start chat');
    setChattingId(founder.id);
    try {
      const { data } = await api.post('/direct/start', { user_id: founder.user_id });
      router.push(`/messages/direct/${data.conversation_id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to open chat');
    } finally {
      setChattingId(null);
    }
  };

  const idleTimer = useRef(null);

  useEffect(() => {
    idleTimer.current = setInterval(() => {
      if (!search) {
        setScanning(true);
        clearTimeout(scanTimeout.current);
        scanTimeout.current = setTimeout(() => setScanning(false), 800);
      }
    }, 2000);
    return () => clearInterval(idleTimer.current);
  }, [search]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setScanning(true);
    clearTimeout(scanTimeout.current);
    scanTimeout.current = setTimeout(() => setScanning(false), 800);
  };

  const filtered = items.filter(i =>
    i.name?.toLowerCase().includes(search.toLowerCase()) ||
    i.industry?.toLowerCase().includes(search.toLowerCase()) ||
    i.one_line_description?.toLowerCase().includes(search.toLowerCase())
  );

  const phaseColors = {
    'Idea':            { bg: 'rgba(99,102,241,0.08)',  color: '#6366F1',  border: 'rgba(99,102,241,0.2)'  },
    'Building':        { bg: 'rgba(245,158,11,0.08)',  color: '#D97706',  border: 'rgba(245,158,11,0.2)'  },
    'Ready to Launch': { bg: 'rgba(34,197,94,0.08)',   color: '#16A34A',  border: 'rgba(34,197,94,0.2)'   },
    'Scaling':         { bg: 'rgba(236,72,153,0.08)',  color: '#DB2777',  border: 'rgba(236,72,153,0.2)'  },
  };

  return (
    <div className="mb-8">


      {/* Section header */}
      <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>
            Investor Dashboard
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Discover Founders
          </h2>
        </div>
        {items.length > 0 && (
          <span className="px-3 py-1 rounded-full text-xs font-bold self-center"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            {filtered.length} of {items.length}
          </span>
        )}
      </div>

      {/* Animated search bar */}
      <div className="relative mb-6">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
          <Search className={`w-4 h-4 ${scanning ? 'scan-icon' : ''}`} style={{ color: scanning ? 'var(--primary)' : 'var(--text-muted)', transition: 'color 0.2s' }} />
        </div>
        <input
          className="w-full rounded-2xl text-sm pl-11 pr-4 py-3.5 transition-all outline-none"
          style={{
            backgroundColor: 'var(--surface)',
            border: `1.5px solid ${scanning ? 'var(--primary)' : 'var(--border)'}`,
            color: 'var(--text-primary)',
            fontFamily: "'DM Sans', sans-serif",
            boxShadow: scanning ? '0 0 0 3px var(--primary-50)' : 'none',
            transition: 'border-color 0.2s, box-shadow 0.2s',
          }}
          placeholder="Search by name, industry, or description…"
          value={search}
          onChange={handleSearchChange}
        />
        {search && (
          <button onClick={() => { setSearch(''); setScanning(false); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'var(--border)', color: 'var(--text-muted)' }}>
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Grid */}
      {fetching ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-anim h-44 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--surface)' }}>
            <Search className="w-6 h-6" style={{ color: 'var(--text-muted)' }} />
          </div>
          <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>No founders found</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Try a different search term</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((founder) => {
            const phase = founder.current_phase;
            const phaseStyle = phaseColors[phase] || phaseColors['Idea'];
            const isInterested = interested.has(founder.id);
            const initial = founder.name?.[0]?.toUpperCase();

            return (
              <button
                key={founder.id}
                onClick={undefined}
                className="founder-card text-left rounded-2xl p-5 flex flex-col gap-3.5 w-full"
                style={{
                  backgroundColor: 'var(--card)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.12)'; e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)'; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>

                {/* Avatar + name */}
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-base font-bold flex-shrink-0 overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, #6366F115 0%, #4f46e520 100%)`,
                      color: '#6366F1',
                      border: '1.5px solid rgba(99,102,241,0.18)',
                      fontFamily: "'Space Grotesk', sans-serif",
                    }}>
                    {founder.photo_url
                      ? <img src={founder.photo_url} alt={founder.name} className="w-full h-full object-cover" />
                      : (initial || <User className="w-5 h-5" />)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-sm truncate"
                        style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                        {founder.name || 'Unnamed'}
                      </h3>
                      {founder.verification_status === 'verified' && <VerifiedBadge size="sm" />}
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {founder.industry || 'Startup'}
                    </p>
                  </div>
                  {/* Arrow hint */}
                  <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: 'var(--text-muted)' }} />
                </div>

                {/* Description */}
                <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                  {founder.one_line_description || founder.tagline || founder.bio || 'No description yet.'}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {phase && (
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold"
                      style={{ backgroundColor: phaseStyle.bg, color: phaseStyle.color, border: `1px solid ${phaseStyle.border}` }}>
                      {phase}
                    </span>
                  )}
                  {founder.funding_goal && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold"
                      style={{ backgroundColor: 'rgba(212,168,48,0.08)', color: '#C89A20', border: '1px solid rgba(212,168,48,0.18)' }}>
                      <DollarSign className="w-2.5 h-2.5" /> ${Number(founder.funding_goal).toLocaleString()}
                    </span>
                  )}
                </div>

                {/* Interest status */}
                {isInterested && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#16A34A' }}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Interest sent
                  </div>
                )}

                {/* Chat button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleChat(founder); }}
                  disabled={chattingId === founder.id}
                  className="w-full flex items-center justify-center gap-2 mt-1 transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #6366F1 0%, #4f46e5 100%)',
                    color: '#fff',
                    borderRadius: '999px',
                    padding: '8px 16px',
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
                    opacity: chattingId === founder.id ? 0.7 : 1,
                  }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(99,102,241,0.5)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(99,102,241,0.3)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  {chattingId === founder.id
                    ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : <MessageCircle className="w-3.5 h-3.5" />}
                  CHAT
                </button>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Session Modal ───────────────────────────────────────────────── */
function SessionModal({ onClose, onStart }) {
  const [form, setForm] = useState({ meetings_today: '', filter_niche: '', filter_stages: [], filter_min_budget: '', filter_max_budget: '' });
  const [loading, setLoading] = useState(false);
  const toggleStage = (s) => setForm(f => ({ ...f, filter_stages: f.filter_stages.includes(s) ? f.filter_stages.filter(x => x !== s) : [...f.filter_stages, s] }));
  const handleProceed = async () => {
    const count = parseInt(form.meetings_today, 10);
    if (!count || count < 1 || count > 30) { toast.error('Enter a number between 1 and 30'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/sessions', { ...form, meetings_today: count, filter_min_budget: form.filter_min_budget || undefined, filter_max_budget: form.filter_max_budget || undefined });
      const sessionId = data?.id || data?.session?.id;
      if (!sessionId) { toast.error('Session created but ID missing'); return; }
      onStart(sessionId);
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to start session'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-enter w-full max-w-md rounded-2xl overflow-hidden"
        style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="px-6 pt-6 pb-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d3272)' }}>
              <Video className="text-white w-[18px] h-[18px]" />
            </div>
            <div>
              <h2 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Start a Session</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Configure your pitch session</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>Meetings today <span style={{ color: 'var(--primary)' }}>*</span></label>
            <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Max 30 per day</p>
            <div className="flex items-center gap-3">
              <input type="number" className="input w-28" placeholder="e.g. 5" min={1} max={30} value={form.meetings_today} onChange={e => setForm(f => ({ ...f, meetings_today: e.target.value }))} autoFocus />
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>sessions</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>Niche / Industry <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
            <input className="input" placeholder="e.g. FinTech, SaaS, HealthTech" value={form.filter_niche} onChange={e => setForm(f => ({ ...f, filter_niche: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>Startup Stage <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
            <div className="flex flex-wrap gap-2">
              {PHASES.map(p => {
                const active = form.filter_stages.includes(p);
                return <button key={p} type="button" onClick={() => toggleStage(p)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={{ backgroundColor: active ? '#1e3a8a' : 'var(--surface)', color: active ? '#fff' : 'var(--text-secondary)', border: `1px solid ${active ? '#1e3a8a' : 'var(--border)'}`, fontFamily: "'DM Sans',sans-serif" }}>{p}</button>;
              })}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>Funding Range ($) <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" className="input" placeholder="Min" min={0} value={form.filter_min_budget} onChange={e => setForm(f => ({ ...f, filter_min_budget: e.target.value }))} />
              <input type="number" className="input" placeholder="Max" min={0} value={form.filter_max_budget} onChange={e => setForm(f => ({ ...f, filter_max_budget: e.target.value }))} />
            </div>
          </div>
          <button onClick={handleProceed} disabled={!form.meetings_today || loading}
            className="w-full py-3 rounded-xl flex items-center justify-center gap-2 font-semibold text-sm text-white transition-all"
            style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d3272)', boxShadow: '0 4px 14px rgba(30,58,138,0.35)' }}>
            <Video className="w-4 h-4" />
            {loading ? 'Starting…' : 'Go Live'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Investor status screen ──────────────────────────────────────── */
function InvestorStatusScreen({ myProfile, onRefresh, onEditProfile }) {
  const status = myProfile?.verification_status;
  const isRejected = status === 'rejected';
  const isPending = status === 'pending_verification';
  const noProfile = !myProfile;
  const iconBg = isPending ? '#fefce8' : isRejected ? '#fef2f2' : 'rgba(99,102,241,0.08)';
  const iconColor = isPending ? '#a16207' : isRejected ? '#dc2626' : '#6366F1';
  const Icon = isPending ? Clock : isRejected ? ShieldX : ShieldCheck;
  return (
    <div className="max-w-md mx-auto py-12 px-4 text-center">
      <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: iconBg }}>
        <Icon className="w-9 h-9" style={{ color: iconColor }} />
      </div>
      <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
        {noProfile && 'Complete your profile'}{isPending && 'Verification in progress'}{isRejected && 'Verification rejected'}
      </h2>
      <p className="text-sm leading-relaxed mb-7" style={{ color: 'var(--text-secondary)' }}>
        {noProfile && 'Fill in your investor profile so our team can verify your account.'}
        {isPending && "Our team reviews investor accounts within 24 hours. You'll receive access once approved."}
        {isRejected && <>Your account was not approved.{myProfile?.admin_notes && <><br /><span className="font-semibold">Reason: {myProfile.admin_notes}</span></>}<br />Update your profile and resubmit.</>}
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button onClick={onEditProfile} className="btn-primary px-6 py-2.5 rounded-xl flex items-center justify-center gap-2">
          <Edit2 className="w-4 h-4" />{noProfile ? 'Complete Profile' : 'Edit Profile'}
        </button>
        {isPending && <button onClick={onRefresh} className="btn-secondary px-6 py-2.5 rounded-xl flex items-center justify-center gap-2"><Clock className="w-4 h-4" /> Refresh</button>}
      </div>
      {noProfile && (
        <div className="mt-10 text-left space-y-3">
          {[{ n: 1, text: 'Fill your investor profile' }, { n: 2, text: 'Submit for verification (within 24h)' }, { n: 3, text: 'Get approved and start 120-second pitch sessions' }].map(({ n, text }) => (
            <div key={n} className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
                style={{ backgroundColor: 'rgba(99,102,241,0.1)', color: '#6366F1', fontFamily: "'Space Grotesk',sans-serif" }}>{n}</div>
              <p className="text-sm pt-1" style={{ color: 'var(--text-secondary)' }}>{text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Reviews section ─────────────────────────────────────────────── */
function ReviewsSection({ userRole, receivedReviews, givenCount }) {
  const [expanded, setExpanded] = useState(false);
  const getOverall = r => userRole === 'investor' ? r.overall_investor : r.overall_founder;
  const criteriaLabels = userRole === 'investor'
    ? [{ key: 'punctuality', label: 'Punctuality' }, { key: 'respectfulness', label: 'Respectfulness' }, { key: 'clarity_decision', label: 'Decision Clarity' }]
    : [{ key: 'pitch_clarity', label: 'Pitch Clarity' }, { key: 'honesty', label: 'Honesty' }, { key: 'preparation', label: 'Preparation' }];
  const shown = expanded ? receivedReviews : receivedReviews.slice(0, 3);

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>My Reviews</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{receivedReviews.length} received · {givenCount} given</p>
        </div>
      </div>
      {receivedReviews.length === 0 ? (
        <div className="rounded-2xl p-8 text-center" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
          <Star className="w-7 h-7 mx-auto mb-2" style={{ color: 'var(--border)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No reviews yet — complete pitch sessions to earn ratings.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map(r => {
            const overall = getOverall(r) || 0;
            return (
              <div key={r.id} className="rounded-2xl p-4" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                      {r.reviewer_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>{r.reviewer_name || 'Anonymous'}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{r.reviewer_detail || (r.reviewer_role === 'investor' ? 'Investor' : 'Founder')} · {new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <StarDisplay value={overall} />
                    <span className="text-xs font-bold" style={{ color: starColor(Math.round(overall)) }}>{overall}/5</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2 p-2.5 rounded-xl" style={{ backgroundColor: 'var(--surface)' }}>
                  {criteriaLabels.map(({ key, label }) => r[key] && (
                    <div key={key} className="text-center">
                      <p className="text-[10px] mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
                      <StarDisplay value={r[key]} />
                    </div>
                  ))}
                </div>
                {r.comment && <p className="text-xs italic px-3 py-2 rounded-xl leading-relaxed" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', borderLeft: '3px solid var(--border)' }}>"{r.comment}"</p>}
              </div>
            );
          })}
          {receivedReviews.length > 3 && (
            <button onClick={() => setExpanded(e => !e)} className="w-full text-xs py-2.5 rounded-xl font-semibold"
              style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
              {expanded ? 'Show less' : `Show ${receivedReviews.length - 3} more reviews`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Send Investor Request Modal ─────────────────────────────────── */
const FUNDING_STAGES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];
function SendRequestModal({ investor, onClose, onSent }) {
  const [form, setForm] = useState({ startup_name: '', why: '', funding_stage: '', ask_amount: '' });
  const [sending, setSending] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (!form.startup_name.trim() || !form.why.trim()) { toast.error('Startup name and description are required'); return; }
    setSending(true);
    try {
      await api.post('/connect-requests', { investor_user_id: investor.user_id, startup_name: form.startup_name.trim(), why: form.why.trim(), funding_stage: form.funding_stage || null, ask_amount: form.ask_amount.trim() || null });
      toast.success('Request sent!'); onSent(investor.user_id); onClose();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSending(false); }
  };
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-enter w-full max-w-md rounded-2xl overflow-hidden" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="px-6 pt-6 pb-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d3272)' }}><Handshake className="text-white w-[18px] h-[18px]" /></div>
            <div><h2 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>Connect with {investor.name}</h2>
              {investor.firm && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{investor.firm}</p>}
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={submit} className="px-6 py-5 space-y-4">
          <div><label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans',sans-serif" }}>Startup Name <span style={{ color: 'var(--primary)' }}>*</span></label>
            <input className="input w-full" placeholder="e.g. Acme AI" value={form.startup_name} onChange={set('startup_name')} maxLength={200} /></div>
          <div><label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans',sans-serif" }}>Why connect? <span style={{ color: 'var(--primary)' }}>*</span></label>
            <textarea className="input w-full resize-none" style={{ height: '100px' }} placeholder="Tell the investor about your startup…" value={form.why} onChange={set('why')} maxLength={1000} />
            <p className="text-xs text-right mt-0.5" style={{ color: 'var(--text-muted)' }}>{form.why.length}/1000</p></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans',sans-serif" }}>Stage</label>
              <select className="input w-full" value={form.funding_stage} onChange={set('funding_stage')}><option value="">Select…</option>{FUNDING_STAGES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div><label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans',sans-serif" }}>Ask Amount</label>
              <input className="input w-full" placeholder="e.g. $50,000" value={form.ask_amount} onChange={set('ask_amount')} maxLength={100} /></div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-xl">Cancel</button>
            <button type="submit" disabled={sending} className="flex-1 py-2.5 rounded-xl flex items-center justify-center gap-2 font-semibold text-sm text-white"
              style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d3272)' }}>
              {sending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send className="w-4 h-4" />}Send Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Incoming connect requests ───────────────────────────────────── */
function IncomingRequestsSection() {
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [acting, setActing] = useState({});
  const load = () => api.get('/connect-requests/incoming').then(r => setRequests(r.data)).catch(() => {}).finally(() => setFetching(false));
  useEffect(() => { load(); }, []);
  const handle = async (id, action) => {
    setActing(p => ({ ...p, [id]: action }));
    try {
      const { data } = await api.post(`/connect-requests/${id}/${action}`);
      if (action === 'accept' && data.conversation_id) { toast.success('Accepted! Opening chat…'); router.push(`/messages/direct/${data.conversation_id}`); }
      else toast('Request declined.');
      setRequests(p => p.filter(r => r.id !== id));
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setActing(p => ({ ...p, [id]: null })); }
  };
  if (!fetching && requests.length === 0) return null;
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>Connect Requests</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Founders who want to connect with you</p>
        </div>
        {requests.length > 0 && <span className="px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>{requests.length}</span>}
      </div>
      {fetching ? <div className="space-y-3">{[0,1].map(i => <div key={i} className="skeleton-anim h-28 rounded-2xl" />)}</div> : (
        <div className="space-y-3">
          {requests.map(r => (
            <div key={r.id} className="rounded-2xl p-4" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl text-sm font-bold flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)', fontFamily: "'Space Grotesk',sans-serif" }}>
                  {r.sender_name?.[0]?.toUpperCase() || <User className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-sm" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>{r.sender_name}</p>
                    <span className="badge badge-secondary text-xs capitalize">{r.sender_role}</span>
                  </div>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: '#6366F1' }}>
                    {r.startup_name}
                    {r.funding_stage && <span className="ml-2 font-normal" style={{ color: 'var(--text-muted)' }}>{r.funding_stage}</span>}
                    {r.ask_amount && <span className="ml-2 font-normal" style={{ color: 'var(--text-muted)' }}>· {r.ask_amount}</span>}
                  </p>
                </div>
              </div>
              <p className="text-xs leading-relaxed mb-3" style={{ color: 'var(--text-secondary)' }}>{r.why}</p>
              <div className="flex gap-2">
                <button onClick={() => handle(r.id, 'accept')} disabled={!!acting[r.id]}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                  style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d3272)', color: '#fff' }}>
                  <CheckCircle2 className="w-3.5 h-3.5" />{acting[r.id] === 'accept' ? 'Accepting…' : 'Accept'}
                </button>
                <button onClick={() => handle(r.id, 'decline')} disabled={!!acting[r.id]}
                  className="flex-1 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                  <XCircle className="w-3.5 h-3.5" />{acting[r.id] === 'decline' ? 'Declining…' : 'Decline'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Meet Investor section ───────────────────────────────────────── */
function MeetInvestorSection() {
  const [investors, setInvestors] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState(null);
  const [sentIds, setSentIds] = useState(new Set());
  const [sentStatuses, setSentStatuses] = useState({});
  useEffect(() => {
    api.get('/investors').then(r => setInvestors(r.data)).catch(() => {}).finally(() => setFetching(false));
    api.get('/connect-requests/sent').then(r => {
      setSentIds(new Set(r.data.map(c => c.investor_id)));
      const s = {}; r.data.forEach(c => { s[c.investor_id] = c.status; }); setSentStatuses(s);
    }).catch(() => {});
  }, []);
  const filtered = investors.filter(i => i.name?.toLowerCase().includes(search.toLowerCase()) || i.firm?.toLowerCase().includes(search.toLowerCase()));
  const statusLabel = id => {
    const s = sentStatuses[id];
    if (s === 'accepted') return { label: 'Accepted ✓', color: '#16a34a' };
    if (s === 'declined') return { label: 'Declined', color: 'var(--text-muted)' };
    if (s === 'pending')  return { label: 'Request Sent', color: '#6366F1' };
    return null;
  };
  return (
    <div className="mb-8">
      {target && <SendRequestModal investor={target} onClose={() => setTarget(null)} onSent={id => { setSentIds(p => new Set([...p, id])); setSentStatuses(p => ({ ...p, [id]: 'pending' })); }} />}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>Meet an Investor</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Send a direct request — if they accept, you can chat & call</p>
        </div>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        <input className="input pl-10 rounded-2xl" placeholder="Search investors…" value={search} onChange={e => setSearch(e.target.value)} style={{ backgroundColor: 'var(--surface)' }} />
      </div>
      {fetching ? <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">{[0,1,2].map(i => <div key={i} className="skeleton-anim h-44 rounded-2xl" />)}</div>
        : filtered.length === 0 ? <div className="text-center py-10 text-sm" style={{ color: 'var(--text-muted)' }}>No verified investors found.</div>
        : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(inv => {
              const st = statusLabel(inv.user_id);
              return (
                <div key={inv.id} className="founder-card rounded-2xl p-4 flex flex-col gap-3"
                  style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'; e.currentTarget.style.borderColor = 'rgba(212,168,48,0.3)'; }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl text-base font-bold flex items-center justify-center flex-shrink-0 overflow-hidden"
                      style={{ background: 'linear-gradient(135deg,rgba(212,168,48,0.12),rgba(212,168,48,0.06))', color: '#D4A830', border: '1.5px solid rgba(212,168,48,0.2)', fontFamily: "'Space Grotesk',sans-serif" }}>
                      {(inv.photo_url || inv.avatar_url) ? <img src={inv.photo_url || inv.avatar_url} alt={inv.name} className="w-full h-full object-cover" /> : inv.name?.[0]?.toUpperCase() || <User className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5"><h3 className="font-bold text-sm truncate" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>{inv.name || 'Unnamed'}</h3><VerifiedBadge size="sm" /></div>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{inv.firm || '—'}</p>
                    </div>
                  </div>
                  {inv.investment_background && <p className="text-xs leading-relaxed line-clamp-2 flex-1" style={{ color: 'var(--text-secondary)' }}>{inv.investment_background}</p>}
                  {inv.focus_industries && (
                    <div className="flex flex-wrap gap-1">
                      {(Array.isArray(inv.focus_industries) ? inv.focus_industries : (inv.focus_industries || '').split(',')).slice(0, 3).map(f => f.trim()).filter(Boolean).map(f => (
                        <span key={f} className="px-2 py-0.5 rounded-lg text-[10px] font-semibold" style={{ backgroundColor: 'rgba(212,168,48,0.08)', color: '#C89A20', border: '1px solid rgba(212,168,48,0.15)' }}>{f}</span>
                      ))}
                    </div>
                  )}
                  {st ? (
                    <div className="w-full py-2 text-center text-xs font-semibold rounded-xl" style={{ backgroundColor: 'var(--surface)', color: st.color }}>{st.label}</div>
                  ) : (
                    <button onClick={() => setTarget(inv)}
                      className="w-full flex items-center justify-center gap-2 transition-all"
                      style={{
                        background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
                        color: '#fff',
                        borderRadius: '999px',
                        padding: '9px 18px',
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        boxShadow: '0 4px 14px rgba(59,130,246,0.35)',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(59,130,246,0.5)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(59,130,246,0.35)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
                      SEND REQUEST <Send className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
    </div>
  );
}

/* ── Newbie discover view ─────────────────────────────────────────── */
function NewbieDiscoverView() {
  const [tab, setTab] = useState('investors');
  const [items, setItems] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [search, setSearch] = useState('');
  const [connectTarget, setConnectTarget] = useState(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentIds, setSentIds] = useState(new Set());
  useEffect(() => {
    setFetching(true); setItems([]);
    const ep = tab === 'investors' ? '/newbies/discover/investors' : '/newbies/discover/founders';
    api.get(ep).then(r => setItems(r.data)).catch(() => {}).finally(() => setFetching(false));
  }, [tab]);
  const filtered = items.filter(i => {
    const q = search.toLowerCase();
    const f = Array.isArray(i.focus_industries) ? i.focus_industries.join(', ') : (i.focus_industries || '');
    return i.name?.toLowerCase().includes(q) || i.firm?.toLowerCase().includes(q) || f.toLowerCase().includes(q) || i.industry?.toLowerCase().includes(q);
  });
  const handleSend = async () => {
    if (!message.trim()) { toast.error('Please write a message'); return; }
    setSending(true);
    try {
      await api.post('/newbies/connect', { target_id: connectTarget.id, message: message.trim() });
      setSentIds(p => new Set([...p, connectTarget.id])); toast.success('Connection request sent!'); setConnectTarget(null); setMessage('');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSending(false); }
  };
  return (
    <div>
      {connectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }} onClick={e => e.target === e.currentTarget && setConnectTarget(null)}>
          <div className="modal-enter w-full max-w-md rounded-2xl p-6" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>Connect with {connectTarget.name}</h2>
              <button onClick={() => setConnectTarget(null)} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <textarea className="input resize-none w-full mb-4" style={{ height: '120px' }} value={message} onChange={e => setMessage(e.target.value)} placeholder="Explain why you'd like to connect…" autoFocus />
            <button onClick={handleSend} disabled={sending || !message.trim()} className="btn-primary w-full py-2.5 rounded-xl flex items-center justify-center gap-2">
              <Send className="w-4 h-4" />{sending ? 'Sending…' : 'Send Connection Request'}
            </button>
          </div>
        </div>
      )}
      <div className="flex gap-1 p-1 rounded-xl mb-5" style={{ backgroundColor: 'var(--surface)' }}>
        {[{ key: 'investors', label: 'Investors', icon: TrendingUp }, { key: 'founders', label: 'Founders', icon: Lightbulb }].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => { setTab(key); setSearch(''); }} className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{ backgroundColor: tab === key ? 'var(--card)' : 'transparent', color: tab === key ? '#6366F1' : 'var(--text-secondary)' }}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>
      <div className="relative mb-5">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        <input className="input pl-10 rounded-2xl" placeholder={`Search ${tab}…`} value={search} onChange={e => setSearch(e.target.value)} style={{ backgroundColor: 'var(--surface)' }} />
      </div>
      {fetching ? <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">{[0,1,2,3,4,5].map(i => <div key={i} className="skeleton-anim h-44 rounded-2xl" />)}</div>
        : filtered.length === 0 ? <div className="text-center py-16 text-sm" style={{ color: 'var(--text-muted)' }}>No {tab} found yet.</div>
        : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(item => (
              <div key={item.id} className="founder-card rounded-2xl p-4 flex flex-col gap-3"
                style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; }}>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl text-base font-bold flex items-center justify-center flex-shrink-0 overflow-hidden"
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)', fontFamily: "'Space Grotesk',sans-serif" }}>
                    {item.photo_url
                      ? <img src={item.photo_url} alt={item.name} className="w-full h-full object-cover" />
                      : (item.name?.[0]?.toUpperCase() || <User className="w-5 h-5" />)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-sm truncate" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>{item.name || 'Unnamed'}</h3>
                      {tab === 'investors' && <VerifiedBadge size="sm" />}
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{item.firm || item.industry || '—'}</p>
                  </div>
                </div>
                {(item.focus_industries || item.industry) && (
                  <div className="flex flex-wrap gap-1.5">
                    {(Array.isArray(item.focus_industries) ? item.focus_industries : (item.focus_industries || item.industry || '').split(',')).slice(0, 3).map(f => f.trim()).filter(Boolean).map(f => (
                      <span key={f} className="badge badge-secondary text-xs">{f}</span>
                    ))}
                  </div>
                )}
                {(item.investment_background || item.one_line_description || item.bio) && (
                  <p className="text-xs leading-relaxed line-clamp-2 flex-1" style={{ color: 'var(--text-secondary)' }}>{item.investment_background || item.one_line_description || item.bio}</p>
                )}
                <button onClick={() => { if (!sentIds.has(item.id)) { setConnectTarget(item); setMessage(''); } }} disabled={sentIds.has(item.id)}
                  className="w-full py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-all"
                  style={{ background: sentIds.has(item.id) ? 'var(--surface)' : 'linear-gradient(135deg,#1e3a8a,#1d3272)', color: sentIds.has(item.id) ? 'var(--text-muted)' : '#fff', border: sentIds.has(item.id) ? '1px solid var(--border)' : 'none' }}>
                  <Send className="w-3 h-3" />{sentIds.has(item.id) ? 'Request Sent' : 'Send Connection Request'}
                </button>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}

/* ── Main dashboard ──────────────────────────────────────────────── */
export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [interested, setInterested] = useState(new Set());
  const [showModal, setShowModal] = useState(false);
  const [myProfile, setMyProfile] = useState(null);
  const [receivedReviews, setReceivedReviews] = useState([]);
  const [givenCount, setGivenCount] = useState(0);
  const [activePitch, setActivePitch] = useState(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  // Request push permission once per browser session after login
  useEffect(() => {
    if (!user) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'default') {
      import('@/lib/push').then(({ requestPushPermission }) => requestPushPermission());
    } else if (Notification.permission === 'granted') {
      import('@/lib/push').then(({ subscribeToPush }) => subscribeToPush());
    }
  }, [user]);

  const loadMyProfile = () => {
    if (!user) return;
    const ep = user.role === 'investor' ? '/investors/profile/me' : user.role === 'startup' ? '/startups/profile/me' : '/newbies/profile/me';
    api.get(ep).then(r => setMyProfile(r.data)).catch(() => setMyProfile(null)).finally(() => setProfileLoading(false));
  };

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'newbie') {
      api.get(user.role === 'investor' ? '/startups' : '/investors').then(r => setItems(r.data)).catch(() => {}).finally(() => setFetching(false));
    } else { setFetching(false); }
    loadMyProfile();
    api.get('/reviews/received').then(r => setReceivedReviews(r.data)).catch(() => {});
    api.get('/reviews/given').then(r => setGivenCount(r.data.length)).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== 'startup') return;
    api.get('/sessions/my-pitch').then(r => setActivePitch(r.data)).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== 'investor') return;
    const onFocus = () => loadMyProfile();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [user]);

  const handleMatch = async (startupId) => {
    if (interested.has(startupId)) return;
    try { await api.post('/matches', { startup_id: startupId }); setInterested(p => new Set([...p, startupId])); toast.success('Interest sent!'); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  if (loading || !user) return null;

  const isVerified = myProfile?.verification_status === 'verified';
  const showDiscoverGrid = user.role === 'startup' || isVerified;
  const { notifications, markRead } = useNotifications();
  const sessionInvites = user.role === 'startup' ? notifications.filter(n => n.type === 'session_invite' && !n.read) : [];

  return (
    <div className="page-shell">
      <style>{STYLES}</style>
      <Navbar />
      {showModal && <SessionModal onClose={() => setShowModal(false)} onStart={id => { setShowModal(false); router.push(`/session/${id}`); }} />}

      <main className="max-w-feed mx-auto px-4 py-6">

        {/* Profile card */}
        {!profileLoading && <ProfileCard user={user} myProfile={myProfile} onEdit={() => router.push('/profile')} />}

        {/* Contextual next-step hint */}
        <NextStepHint user={user} myProfile={myProfile} profileLoading={profileLoading} />

        {/* Quick action buttons */}
        <QuickActions
          showSession={user.role === 'investor' && isVerified}
          onStartSession={() => setShowModal(true)}
          onCommunity={() => router.push('/community')}
        />

        {/* Active pitch banner */}
        {activePitch && (
          <div className="mb-5 p-4 rounded-2xl flex items-center justify-between gap-4"
            style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d3272)', color: '#fff' }}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                <PhoneCall className="text-white w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm" style={{ fontFamily: "'Space Grotesk',sans-serif" }}>You're in a pitch queue</p>
                <p className="text-xs opacity-75 truncate">Position #{activePitch.queue_position} · {activePitch.investor_name || 'Investor'}'s session</p>
              </div>
            </div>
            <button onClick={() => router.push(`/pitch/${activePitch.invite_id}?s=${activePitch.session_id}`)}
              className="flex-shrink-0 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
              style={{ backgroundColor: '#fff', color: '#1e3a8a' }}>
              <Video className="w-3.5 h-3.5" /> Go Live
            </button>
          </div>
        )}

        {/* Session invite banners */}
        {sessionInvites.length > 0 && (
          <div className="space-y-3 mb-5">
            {sessionInvites.map(invite => (
              <div key={invite.id} className="flex items-start gap-4 p-4 rounded-2xl"
                style={{ backgroundColor: 'var(--primary-50)', border: '1.5px solid var(--primary-100)' }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--primary)' }}>
                  <Bell className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm mb-0.5" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--primary)' }}>{invite.title}</p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{invite.body}</p>
                </div>
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button onClick={async () => { await markRead(invite.id); router.push(`/session/${invite.data?.session_id}`); }} className="btn-primary text-xs py-1.5 px-3 rounded-lg">View</button>
                  <button onClick={() => markRead(invite.id)} className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>Dismiss</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reviews */}
        {(receivedReviews.length > 0 || givenCount > 0) && (
          <ReviewsSection userRole={user.role} receivedReviews={receivedReviews} givenCount={givenCount} />
        )}

        {/* Investor: incoming connect requests */}
        {user.role === 'investor' && isVerified && <IncomingRequestsSection />}

        {/* Investor: not verified */}
        {user.role === 'investor' && !profileLoading && !isVerified && (
          <InvestorStatusScreen myProfile={myProfile} onRefresh={loadMyProfile} onEditProfile={() => router.push('/profile')} />
        )}

        {/* Newbie */}
        {user.role === 'newbie' && (
          <div>
            <h1 className="text-2xl font-extrabold mb-5" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>Discover</h1>
            <MeetInvestorSection />
            <NewbieDiscoverView />
          </div>
        )}

        {/* Discover grid — investor sees founders */}
        {user.role === 'investor' && isVerified && (
          <DiscoverFounders items={items} fetching={fetching} interested={interested} onInterest={handleMatch} />
        )}

        {/* Startup: meet investors + discover */}
        {user.role === 'startup' && (
          <MeetInvestorSection />
        )}

      </main>
    </div>
  );
}
