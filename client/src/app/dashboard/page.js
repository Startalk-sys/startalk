'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import {
  Search, Briefcase, DollarSign, Heart, Video, X,
  ShieldCheck, ChevronRight, Clock, Edit2, CheckCircle,
  User, AlertCircle, ShieldX, Bell, Star, MessageSquare, Users,
  Send, TrendingUp, Lightbulb, PhoneCall, Handshake, Phone,
  CheckCircle2, XCircle,
} from 'lucide-react';
import { useNotifications } from '@/context/NotificationsContext';

const PHASES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

// ── Session Modal ────────────────────────────────────────────────
function SessionModal({ onClose, onStart }) {
  const [form, setForm] = useState({
    meetings_today: '',
    filter_niche: '',
    filter_stages: [],
    filter_min_budget: '',
    filter_max_budget: '',
  });
  const [loading, setLoading] = useState(false);

  const toggleStage = (stage) => {
    const curr = form.filter_stages;
    setForm({
      ...form,
      filter_stages: curr.includes(stage)
        ? curr.filter((s) => s !== stage)
        : [...curr, stage],
    });
  };

  const handleProceed = async () => {
    const count = parseInt(form.meetings_today, 10);
    if (!count || count < 1 || count > 30) {
      toast.error('Enter a number between 1 and 30');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/sessions', {
        ...form,
        meetings_today: count,
        filter_min_budget: form.filter_min_budget || undefined,
        filter_max_budget: form.filter_max_budget || undefined,
      });
      const sessionId = data?.id || data?.session?.id;
      if (!sessionId) {
        toast.error('Session created but ID missing — check server response');
        return;
      }
      onStart(sessionId);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary-100)' }}>
              <Video className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            </div>
            <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Start a Session
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              How many meetings today? *
            </label>
            <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Max 30 per day</p>
            <div className="flex items-center gap-3">
              <input
                type="number" className="input w-28" placeholder="e.g. 5" min={1} max={30}
                value={form.meetings_today}
                onChange={(e) => setForm({ ...form, meetings_today: e.target.value })}
                autoFocus
              />
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>sessions today</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Niche / Industry <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <input className="input" placeholder="e.g. FinTech, SaaS, HealthTech"
              value={form.filter_niche} onChange={(e) => setForm({ ...form, filter_niche: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Startup Stage <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {PHASES.map((p) => {
                const active = form.filter_stages.includes(p);
                return (
                  <button key={p} type="button" onClick={() => toggleStage(p)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{
                      fontFamily: "'DM Sans', sans-serif",
                      backgroundColor: active ? 'var(--primary)' : 'var(--surface)',
                      color: active ? '#ffffff' : 'var(--text-secondary)',
                      border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                    }}
                  >{p}</button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Funding Range ($) <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" className="input" placeholder="Min e.g. 50000" min={0}
                value={form.filter_min_budget} onChange={(e) => setForm({ ...form, filter_min_budget: e.target.value })} />
              <input type="number" className="input" placeholder="Max e.g. 500000" min={0}
                value={form.filter_max_budget} onChange={(e) => setForm({ ...form, filter_max_budget: e.target.value })} />
            </div>
          </div>

          <button onClick={handleProceed} disabled={!form.meetings_today || loading}
            className="btn-primary w-full py-3 rounded-lg flex items-center justify-center gap-2 mt-2">
            <Video className="w-4 h-4" />
            {loading ? 'Starting session…' : 'Proceed'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Profile Summary Card ─────────────────────────────────────────
function ProfileCard({ user, myProfile, onEdit }) {
  const isInvestor = user.role === 'investor';
  const status = myProfile?.verification_status;

  return (
    <div className="card p-5 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <div
          className="avatar w-14 h-14 text-lg font-bold flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
        >
          {myProfile?.name?.[0]?.toUpperCase() || <User className="w-6 h-6" />}
        </div>
        <div className="min-w-0">
          <p className="font-bold text-base truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            {myProfile?.name || 'No name set'}
          </p>
          <p className="text-xs truncate mb-1.5" style={{ color: 'var(--text-muted)' }}>
            {isInvestor ? (myProfile?.firm || user.email) : (myProfile?.industry || user.email)}
          </p>

          {/* Investor: verification status badge */}
          {isInvestor && !status && (
            <span className="badge badge-warning inline-flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Profile not submitted
            </span>
          )}
          {isInvestor && status === 'pending_verification' && (
            <span className="badge badge-warning inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> Verification pending
            </span>
          )}
          {isInvestor && status === 'verified' && (
            <span className="badge badge-gold inline-flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> Verified Investor
            </span>
          )}
          {isInvestor && status === 'rejected' && (
            <span className="badge badge-error inline-flex items-center gap-1">
              <ShieldX className="w-3 h-3" /> Verification rejected
            </span>
          )}

          {/* Cumulative score badge */}
          {myProfile?.cumulative_score != null && (
            <div className="flex items-center gap-1.5 mt-1">
              {(() => { const sc = myProfile.cumulative_score; const c = sc <= 40 ? '#EF4444' : sc <= 60 ? '#EAB308' : '#22C55E'; return (<>
                <Star className="w-3.5 h-3.5" style={{ fill: c, color: c }} />
                <span className="text-xs font-bold" style={{ color: c }}>
                  {sc}/100
                </span>
              </>); })()}
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                ({myProfile.total_reviews} {myProfile.total_reviews === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          )}

          {/* Startup: completeness bar */}
          {!isInvestor && myProfile && (
            <div className="flex items-center gap-2 mt-1">
              <div className="w-28 h-1.5 rounded-full" style={{ backgroundColor: 'var(--border)' }}>
                <div
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: `${myProfile.completeness_score || 0}%`,
                    backgroundColor: (myProfile.completeness_score || 0) >= 80 ? '#22C55E'
                      : (myProfile.completeness_score || 0) >= 50 ? '#F59E0B'
                      : 'var(--primary)',
                  }}
                />
              </div>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {myProfile.completeness_score || 0}% complete
              </span>
            </div>
          )}
        </div>
      </div>
      <button onClick={onEdit}
        className="btn-secondary flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg flex-shrink-0">
        <Edit2 className="w-3.5 h-3.5" /> Edit Profile
      </button>
    </div>
  );
}

// ── Investor Status Screen (unverified) ──────────────────────────
function InvestorStatusScreen({ myProfile, onRefresh, onEditProfile }) {
  const status = myProfile?.verification_status;
  const isRejected = status === 'rejected';
  const isPending = status === 'pending_verification';
  const noProfile = !myProfile;

  return (
    <div className="max-w-lg mx-auto py-10 px-4 text-center">
      {/* Icon */}
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
        style={{ backgroundColor: isPending ? '#fefce8' : isRejected ? '#fef2f2' : 'var(--primary-50)' }}
      >
        {isPending && <Clock className="w-10 h-10" style={{ color: '#a16207' }} />}
        {isRejected && <ShieldX className="w-10 h-10" style={{ color: '#dc2626' }} />}
        {!isPending && !isRejected && <ShieldCheck className="w-10 h-10" style={{ color: 'var(--primary)' }} />}
      </div>

      {/* Heading */}
      <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
        {noProfile && 'Complete your profile'}
        {isPending && 'Verification in progress'}
        {isRejected && 'Verification rejected'}
      </h2>

      {/* Sub-text */}
      <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--text-secondary)' }}>
        {noProfile && 'Fill in your investor profile so our team can verify your account. Once approved, you can start pitch sessions with founders.'}
        {isPending && "Our team reviews investor accounts within 24 hours. You'll receive access to pitch sessions as soon as you're approved. Check back here or click Refresh below."}
        {isRejected && (
          <>
            Your account was not approved.
            {myProfile?.admin_notes && <><br /><span className="font-semibold">Reason: {myProfile.admin_notes}</span></>}
            <br />Update your profile and resubmit for review.
          </>
        )}
      </p>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button onClick={onEditProfile} className="btn-primary px-6 py-2.5 rounded-lg flex items-center justify-center gap-2">
          <Edit2 className="w-4 h-4" />
          {noProfile ? 'Complete Profile' : 'Edit Profile'}
        </button>
        {isPending && (
          <button onClick={onRefresh} className="btn-secondary px-6 py-2.5 rounded-lg flex items-center justify-center gap-2">
            <Clock className="w-4 h-4" /> Refresh Status
          </button>
        )}
      </div>

      {/* Steps (only when no profile yet) */}
      {noProfile && (
        <div className="mt-10 text-left space-y-3">
          {[
            { n: 1, text: 'Fill your investor profile' },
            { n: 2, text: 'Submit for verification (admin reviews within 24h)' },
            { n: 3, text: 'Get approved and start 120-second pitch sessions' },
          ].map(({ n, text }) => (
            <div key={n} className="flex items-start gap-3">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
                style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {n}
              </div>
              <p className="text-sm pt-1" style={{ color: 'var(--text-secondary)' }}>{text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Star colour by rating ────────────────────────────────────────
function starColor(rating) {
  if (rating <= 2) return '#EF4444';
  if (rating === 3) return '#EAB308';
  return '#22C55E';
}

// ── Star display (read-only) ─────────────────────────────────────
function StarDisplay({ value, max = 5 }) {
  const color = value ? starColor(Math.round(value)) : 'var(--border)';
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className="w-3.5 h-3.5"
          style={{
            fill: i < value ? color : 'transparent',
            color: i < value ? color : 'var(--border)',
          }}
        />
      ))}
    </div>
  );
}

// ── Reviews Section ──────────────────────────────────────────────
function ReviewsSection({ userRole, receivedReviews, givenCount }) {
  const [expanded, setExpanded] = useState(false);

  const getOverall = (r) =>
    userRole === 'investor' ? r.overall_investor : r.overall_founder;

  const criteriaLabels = userRole === 'investor'
    ? [
        { key: 'punctuality',      label: 'Punctuality' },
        { key: 'respectfulness',   label: 'Respectfulness' },
        { key: 'clarity_decision', label: 'Decision Clarity' },
        { key: 'overall_investor', label: 'Overall' },
      ]
    : [
        { key: 'pitch_clarity',   label: 'Pitch Clarity' },
        { key: 'honesty',         label: 'Honesty' },
        { key: 'preparation',     label: 'Preparation' },
        { key: 'overall_founder', label: 'Overall' },
      ];

  const shown = expanded ? receivedReviews : receivedReviews.slice(0, 3);

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold flex items-center gap-2"
          style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
          <Star className="w-4 h-4" style={{ color: 'var(--primary)' }} />
          My Reviews
        </h2>
        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" />
            {givenCount} given
          </span>
          <span>·</span>
          <span>{receivedReviews.length} received</span>
        </div>
      </div>

      {receivedReviews.length === 0 ? (
        <div className="card p-5 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          No reviews received yet. Complete pitch sessions to earn ratings.
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                    {r.reviewer_name || 'Anonymous'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {r.reviewer_detail || (r.reviewer_role === 'investor' ? 'Investor' : 'Founder')}
                    {' · '}
                    {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <StarDisplay value={getOverall(r) || 0} />
                  <span className="text-xs font-bold ml-1" style={{ color: 'var(--primary)' }}>
                    {getOverall(r)}/5
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1 mb-2">
                {criteriaLabels.slice(0, 3).map(({ key, label }) => r[key] && (
                  <div key={key} className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span>{label}</span>
                    <StarDisplay value={r[key]} />
                  </div>
                ))}
              </div>

              {r.comment && (
                <p className="text-xs italic mt-1 px-2 py-1.5 rounded-lg"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}>
                  "{r.comment}"
                </p>
              )}
            </div>
          ))}

          {receivedReviews.length > 3 && (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="w-full text-xs py-2 rounded-lg transition-colors"
              style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-50)', border: '1px solid var(--primary-100)' }}
            >
              {expanded ? 'Show less' : `Show ${receivedReviews.length - 3} more reviews`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Newbie Discover View ─────────────────────────────────────────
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
    setFetching(true);
    setItems([]);
    const endpoint = tab === 'investors' ? '/newbies/discover/investors' : '/newbies/discover/founders';
    api.get(endpoint)
      .then((r) => setItems(r.data))
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [tab]);

  const filtered = items.filter((i) => {
    const q = search.toLowerCase();
    const fields = Array.isArray(i.focus_industries)
      ? i.focus_industries.join(', ')
      : (i.focus_industries || '');
    return (
      i.name?.toLowerCase().includes(q) ||
      i.firm?.toLowerCase().includes(q) ||
      fields.toLowerCase().includes(q) ||
      i.industry?.toLowerCase().includes(q)
    );
  });

  const handleSendRequest = async () => {
    if (!message.trim()) { toast.error('Please write a message explaining why you want to connect'); return; }
    setSending(true);
    try {
      await api.post('/newbies/connect', { target_id: connectTarget.id, message: message.trim() });
      setSentIds((prev) => new Set([...prev, connectTarget.id]));
      toast.success('Connection request sent!');
      setConnectTarget(null);
      setMessage('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send request');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      {/* Connection request modal */}
      {connectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
          onClick={(e) => e.target === e.currentTarget && setConnectTarget(null)}
        >
          <div className="w-full max-w-md rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                Connect with {connectTarget.name}
              </h2>
              <button onClick={() => setConnectTarget(null)} className="btn-ghost p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
              Explain why you'd like to connect and what you hope to learn.
            </p>
            <textarea
              className="input resize-none w-full mb-4"
              style={{ height: '120px' }}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="I'm interested in your work in FinTech and would love to learn about how you evaluate early-stage startups..."
              autoFocus
            />
            <button
              onClick={handleSendRequest}
              disabled={sending || !message.trim()}
              className="btn-primary w-full py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending…' : 'Send Connection Request'}
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl mb-5" style={{ backgroundColor: 'var(--surface)' }}>
        {[
          { key: 'investors', label: 'Investors', icon: TrendingUp },
          { key: 'founders',  label: 'Founders',  icon: Lightbulb },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => { setTab(key); setSearch(''); }}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{
              fontFamily: "'DM Sans', sans-serif",
              backgroundColor: tab === key ? 'var(--card)' : 'transparent',
              color: tab === key ? 'var(--primary)' : 'var(--text-secondary)',
              boxShadow: tab === key ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        <input
          className="input pl-10 rounded-full"
          placeholder={`Search ${tab}…`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ backgroundColor: 'var(--surface)' }}
        />
      </div>

      {/* Results */}
      {fetching ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-44 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-sm" style={{ color: 'var(--text-muted)' }}>
          No {tab} found yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="card card-hover flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="avatar w-12 h-12 text-base font-bold flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  {item.name?.[0]?.toUpperCase() || <User className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                      {item.name || 'Unnamed'}
                    </h3>
                    {tab === 'investors' && <VerifiedBadge size="sm" />}
                  </div>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {item.firm || item.industry || '—'}
                  </p>
                </div>
              </div>

              {/* Fields / industries */}
              {(item.focus_industries || item.industry) && (
                <div className="flex flex-wrap gap-1.5">
                  {(Array.isArray(item.focus_industries)
                    ? item.focus_industries
                    : (item.focus_industries || item.industry || '').split(',')
                  ).slice(0, 3).map((f) => f.trim()).filter(Boolean).map((f) => (
                    <span key={f} className="badge badge-secondary text-xs">{f}</span>
                  ))}
                </div>
              )}

              {/* Investment background / pitch desc */}
              {(item.investment_background || item.one_line_description || item.bio) && (
                <p className="text-xs leading-relaxed line-clamp-2 flex-1" style={{ color: 'var(--text-secondary)' }}>
                  {item.investment_background || item.one_line_description || item.bio}
                </p>
              )}

              <button
                onClick={() => { if (!sentIds.has(item.id)) { setConnectTarget(item); setMessage(''); } }}
                disabled={sentIds.has(item.id)}
                className="btn-primary w-full py-2 text-sm rounded-md flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                {sentIds.has(item.id) ? 'Request Sent' : 'Send Connection Request'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Send Investor Request Modal ──────────────────────────────────
const FUNDING_STAGES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

function SendRequestModal({ investor, onClose, onSent }) {
  const [form, setForm] = useState({ startup_name: '', why: '', funding_stage: '', ask_amount: '' });
  const [sending, setSending] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.startup_name.trim() || !form.why.trim()) {
      toast.error('Startup name and description are required');
      return;
    }
    setSending(true);
    try {
      await api.post('/connect-requests', {
        investor_user_id: investor.user_id,
        startup_name:  form.startup_name.trim(),
        why:           form.why.trim(),
        funding_stage: form.funding_stage || null,
        ask_amount:    form.ask_amount.trim() || null,
      });
      toast.success('Request sent! You\'ll be notified when they respond.');
      onSent(investor.user_id);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send request');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary-100)' }}>
              <Handshake className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                Connect with {investor.name}
              </h2>
              {investor.firm && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{investor.firm}</p>}
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Startup Name *
            </label>
            <input className="input w-full" placeholder="e.g. Acme AI" value={form.startup_name} onChange={set('startup_name')} maxLength={200} />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Why do you want to connect? *
            </label>
            <textarea
              className="input w-full resize-none"
              style={{ height: '110px' }}
              placeholder="Tell the investor about your startup and why you want to connect with them specifically…"
              value={form.why}
              onChange={set('why')}
              maxLength={1000}
            />
            <p className="text-xs text-right mt-0.5" style={{ color: 'var(--text-muted)' }}>{form.why.length}/1000</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
                Stage
              </label>
              <select className="input w-full" value={form.funding_stage} onChange={set('funding_stage')}>
                <option value="">Select…</option>
                {FUNDING_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
                Ask Amount
              </label>
              <input className="input w-full" placeholder="e.g. $50,000" value={form.ask_amount} onChange={set('ask_amount')} maxLength={100} />
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">Cancel</button>
            <button type="submit" disabled={sending} className="btn-primary flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2">
              {sending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
              Send Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Meet Investor Section (startup + newbie on discover) ─────────
function MeetInvestorSection() {
  const [investors, setInvestors] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState(null);
  const [sentIds, setSentIds] = useState(new Set());
  const [sentStatuses, setSentStatuses] = useState({});

  useEffect(() => {
    api.get('/investors').then((r) => setInvestors(r.data)).catch(() => {}).finally(() => setFetching(false));
    api.get('/connect-requests/sent').then((r) => {
      const ids = new Set(r.data.map((c) => c.investor_id));
      const statuses = {};
      r.data.forEach((c) => { statuses[c.investor_id] = c.status; });
      setSentIds(ids);
      setSentStatuses(statuses);
    }).catch(() => {});
  }, []);

  const filtered = investors.filter((i) => {
    const q = search.toLowerCase();
    return i.name?.toLowerCase().includes(q) || i.firm?.toLowerCase().includes(q);
  });

  const statusLabel = (investorUserId) => {
    const s = sentStatuses[investorUserId];
    if (s === 'accepted') return { label: 'Accepted ✓', color: '#16a34a' };
    if (s === 'declined') return { label: 'Declined', color: 'var(--text-muted)' };
    if (s === 'pending')  return { label: 'Request Sent', color: 'var(--primary)' };
    return null;
  };

  return (
    <div className="mb-8">
      {target && (
        <SendRequestModal
          investor={target}
          onClose={() => setTarget(null)}
          onSent={(investorUserId) => {
            setSentIds((p) => new Set([...p, investorUserId]));
            setSentStatuses((p) => ({ ...p, [investorUserId]: 'pending' }));
          }}
        />
      )}

      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--primary-100)' }}>
          <Handshake className="w-4 h-4" style={{ color: 'var(--primary)' }} />
        </div>
        <div>
          <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Meet an Investor
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Send a direct request — if they accept, you can chat &amp; call
          </p>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        <input
          className="input pl-10 rounded-full"
          placeholder="Search investors…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ backgroundColor: 'var(--surface)' }}
        />
      </div>

      {fetching ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-44 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-10 text-sm" style={{ color: 'var(--text-muted)' }}>No verified investors found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((inv) => {
            const st = statusLabel(inv.user_id);
            const alreadySent = sentIds.has(inv.user_id);
            return (
              <div key={inv.id} className="card flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="avatar w-11 h-11 text-base font-bold flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {inv.photo_url
                      ? <img src={inv.photo_url} alt={inv.name} className="w-full h-full object-cover rounded-full" />
                      : inv.name?.[0]?.toUpperCase() || <User className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-sm truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                        {inv.name || 'Unnamed'}
                      </h3>
                      <VerifiedBadge size="sm" />
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{inv.firm || '—'}</p>
                  </div>
                </div>

                {inv.investment_background && (
                  <p className="text-xs leading-relaxed line-clamp-2 flex-1" style={{ color: 'var(--text-secondary)' }}>
                    {inv.investment_background}
                  </p>
                )}

                {inv.focus_industries && (
                  <div className="flex flex-wrap gap-1">
                    {(Array.isArray(inv.focus_industries) ? inv.focus_industries : (inv.focus_industries || '').split(',')).slice(0, 3).map((f) => f.trim()).filter(Boolean).map((f) => (
                      <span key={f} className="badge badge-secondary text-xs">{f}</span>
                    ))}
                  </div>
                )}

                {st ? (
                  <div className="w-full py-2 text-center text-sm font-semibold rounded-lg" style={{ backgroundColor: 'var(--surface)', color: st.color }}>
                    {st.label}
                  </div>
                ) : (
                  <button
                    onClick={() => setTarget(inv)}
                    className="btn-primary w-full py-2 text-sm rounded-lg flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Request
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

// ── Incoming Connect Requests (investor discover) ─────────────────
function IncomingRequestsSection() {
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [acting, setActing] = useState({});

  const load = () => {
    api.get('/connect-requests/incoming').then((r) => setRequests(r.data)).catch(() => {}).finally(() => setFetching(false));
  };

  useEffect(() => { load(); }, []);

  const handle = async (id, action) => {
    setActing((p) => ({ ...p, [id]: action }));
    try {
      const { data } = await api.post(`/connect-requests/${id}/${action}`);
      if (action === 'accept' && data.conversation_id) {
        toast.success('Request accepted! Opening chat…');
        router.push(`/messages/direct/${data.conversation_id}`);
      } else {
        toast('Request declined.');
      }
      setRequests((p) => p.filter((r) => r.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    } finally {
      setActing((p) => ({ ...p, [id]: null }));
    }
  };

  if (!fetching && requests.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--primary-100)' }}>
          <Handshake className="w-4 h-4" style={{ color: 'var(--primary)' }} />
        </div>
        <div>
          <h2 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            Connect Requests
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Founders and builders who want to connect with you</p>
        </div>
        {requests.length > 0 && (
          <span className="ml-auto px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: 'var(--primary)', color: '#fff' }}>
            {requests.length}
          </span>
        )}
      </div>

      {fetching ? (
        <div className="space-y-3">{Array.from({ length: 2 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="avatar w-10 h-10 text-sm font-bold flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                  {r.sender_name?.[0]?.toUpperCase() || <User className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                    {r.sender_name}
                    <span className="ml-2 badge badge-secondary text-xs font-normal capitalize">{r.sender_role}</span>
                  </p>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--primary)' }}>
                    {r.startup_name}
                    {r.funding_stage && <span className="ml-2 font-normal" style={{ color: 'var(--text-muted)' }}>{r.funding_stage}</span>}
                    {r.ask_amount && <span className="ml-2 font-normal" style={{ color: 'var(--text-muted)' }}>· {r.ask_amount}</span>}
                  </p>
                </div>
              </div>
              <p className="text-xs leading-relaxed mb-3 px-1" style={{ color: 'var(--text-secondary)' }}>
                {r.why}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handle(r.id, 'accept')}
                  disabled={!!acting[r.id]}
                  className="flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                  style={{ backgroundColor: 'var(--primary)', color: '#fff' }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {acting[r.id] === 'accept' ? 'Accepting…' : 'Accept'}
                </button>
                <button
                  onClick={() => handle(r.id, 'decline')}
                  disabled={!!acting[r.id]}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  {acting[r.id] === 'decline' ? 'Declining…' : 'Decline'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────────
export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [fetching, setFetching] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [interested, setInterested] = useState(new Set());
  const [showModal, setShowModal] = useState(false);
  const [myProfile, setMyProfile] = useState(null);
  const [receivedReviews, setReceivedReviews] = useState([]);
  const [givenCount, setGivenCount] = useState(0);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const loadMyProfile = () => {
    if (!user) return;
    const ep = user.role === 'investor' ? '/investors/profile/me'
             : user.role === 'startup'  ? '/startups/profile/me'
             : '/newbies/profile/me';
    api.get(ep)
      .then((r) => setMyProfile(r.data))
      .catch(() => setMyProfile(null))
      .finally(() => setProfileLoading(false));
  };

  useEffect(() => {
    if (!user) return;

    // Newbies load their own discover items per-tab inside NewbieDiscoverView
    if (user.role !== 'newbie') {
      const endpoint = user.role === 'investor' ? '/startups' : '/investors';
      api.get(endpoint)
        .then((r) => setItems(r.data))
        .catch(() => {})
        .finally(() => setFetching(false));
    } else {
      setFetching(false);
    }

    loadMyProfile();

    api.get('/reviews/received').then((r) => setReceivedReviews(r.data)).catch(() => {});
    api.get('/reviews/given').then((r) => setGivenCount(r.data.length)).catch(() => {});
  }, [user]);

  const [activePitch, setActivePitch] = useState(null);

  useEffect(() => {
    if (!user || user.role !== 'startup') return;
    api.get('/sessions/my-pitch')
      .then((r) => setActivePitch(r.data))
      .catch(() => {});
  }, [user]);

  // Re-check verification whenever tab gets focus
  useEffect(() => {
    if (!user || user.role !== 'investor') return;
    const onFocus = () => loadMyProfile();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [user]);

  const filtered = items.filter((i) =>
    i.name?.toLowerCase().includes(search.toLowerCase()) ||
    i.industry?.toLowerCase().includes(search.toLowerCase()) ||
    i.firm?.toLowerCase().includes(search.toLowerCase())
  );

  const handleMatch = async (startupId) => {
    if (interested.has(startupId)) return;
    try {
      await api.post('/matches', { startup_id: startupId });
      setInterested((prev) => new Set([...prev, startupId]));
      toast.success('Interest sent!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send interest');
    }
  };

  const handleSessionStart = (sessionId) => {
    setShowModal(false);
    router.push(`/session/${sessionId}`);
  };

  if (loading || !user) return null;

  const isVerified = myProfile?.verification_status === 'verified';
  const showDiscoverGrid = user.role === 'startup' || isVerified;

  // Session invites for founders — unread session_invite notifications
  const { notifications, markRead } = useNotifications();
  const sessionInvites = user.role === 'startup'
    ? notifications.filter((n) => n.type === 'session_invite' && !n.read)
    : [];

  return (
    <div className="page-shell">
      <Navbar />

      {showModal && (
        <SessionModal onClose={() => setShowModal(false)} onStart={handleSessionStart} />
      )}

      <main className="max-w-feed mx-auto px-4 py-6">

        {/* Profile summary card — always shown */}
        {!profileLoading && (
          <div className="mb-5">
            <ProfileCard
              user={user}
              myProfile={myProfile}
              onEdit={() => router.push('/profile')}
            />
          </div>
        )}

        {/* ── FOUNDER: active pitch room banner ── */}
        {activePitch && (
          <div
            className="mb-5 p-4 rounded-xl flex items-center justify-between gap-4"
            style={{ backgroundColor: 'var(--primary)', color: '#fff' }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <PhoneCall className="w-5 h-5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="font-bold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  You're in a pitch queue
                </p>
                <p className="text-xs opacity-80 truncate">
                  Position #{activePitch.queue_position} · {activePitch.investor_name || 'Investor'}'s session
                </p>
              </div>
            </div>
            <button
              onClick={() => router.push(`/pitch/${activePitch.invite_id}?s=${activePitch.session_id}`)}
              className="flex-shrink-0 text-sm font-semibold px-4 py-2 rounded-lg flex items-center gap-2"
              style={{ backgroundColor: '#fff', color: 'var(--primary)' }}
            >
              <Video className="w-4 h-4" /> Go to Pitch Room
            </button>
          </div>
        )}

        {/* ── FOUNDER: session invite banners ── */}
        {sessionInvites.length > 0 && (
          <div className="space-y-3 mb-5">
            {sessionInvites.map((invite) => (
              <div
                key={invite.id}
                className="flex items-start gap-4 p-4 rounded-xl"
                style={{ backgroundColor: 'var(--primary-50)', border: '2px solid var(--primary-100)' }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm mb-0.5" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--primary)' }}>
                    {invite.title}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {invite.body}
                  </p>
                </div>
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button
                    onClick={async () => {
                      await markRead(invite.id);
                      router.push(`/session/${invite.data?.session_id}`);
                    }}
                    className="btn-primary text-xs py-1.5 px-3 rounded-lg"
                  >
                    View Session
                  </button>
                  <button
                    onClick={() => markRead(invite.id)}
                    className="text-xs text-center"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── JOIN COMMUNITY BANNER ── */}
        <div className="mb-5 card p-4 flex items-center justify-between gap-4"
          style={{ border: '1.5px solid var(--primary-100)', backgroundColor: 'var(--primary-50)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--primary)' }}>
              <Users className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
                Join a Community
              </p>
              <p className="text-xs" style={{ color:'var(--text-secondary)' }}>
                Chat, share posts, and connect with investors, founders &amp; newbies.
              </p>
            </div>
          </div>
          <button onClick={() => router.push('/community')}
            className="btn-primary px-4 py-2 rounded-lg text-sm flex-shrink-0 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Join
          </button>
        </div>

        {/* ── REVIEWS SECTION ── */}
        {(receivedReviews.length > 0 || givenCount > 0) && (
          <ReviewsSection
            userRole={user.role}
            receivedReviews={receivedReviews}
            givenCount={givenCount}
          />
        )}

        {/* ── INVESTOR: incoming connect requests ── */}
        {user.role === 'investor' && isVerified && <IncomingRequestsSection />}

        {/* ── INVESTOR: not yet verified ── */}
        {user.role === 'investor' && !profileLoading && !isVerified && (
          <InvestorStatusScreen
            myProfile={myProfile}
            onRefresh={loadMyProfile}
            onEditProfile={() => router.push('/profile')}
          />
        )}

        {/* ── NEWBIE: discover investors & founders ── */}
        {user.role === 'newbie' && (
          <div>
            <h1 className="text-2xl font-bold mb-5" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Discover
            </h1>
            <MeetInvestorSection />
            <NewbieDiscoverView />
          </div>
        )}

        {/* ── DISCOVER GRID: verified investor or founder ── */}
        {showDiscoverGrid && (
          <>
            {/* Header row */}
            <div className="flex items-center justify-between mb-5 gap-4">
              <h1 className="text-2xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                {user.role === 'investor' ? 'Discover Founders' : 'Meet Investors'}
              </h1>

              {/* Start a Session — verified investor only */}
              {user.role === 'investor' && isVerified && (
                <button
                  onClick={() => setShowModal(true)}
                  className="btn-primary px-5 py-2.5 rounded-lg flex items-center gap-2 text-sm flex-shrink-0"
                >
                  <Video className="w-4 h-4" /> Start a Session
                </button>
              )}
            </div>

            {/* Search */}
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
              <input
                className="input pl-10 rounded-full"
                placeholder={`Search ${user.role === 'investor' ? 'startups' : 'investors'}…`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ backgroundColor: 'var(--surface)' }}
              />
            </div>

            {/* Grid */}
            {fetching ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton h-52 rounded-xl" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20 text-sm" style={{ color: 'var(--text-muted)' }}>
                No profiles found yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((item) => (
                  <div key={item.id} className="card card-hover flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="avatar w-12 h-12 text-base font-bold flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}
                      >
                        {item.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-bold text-sm truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                            {item.name}
                          </h3>
                          {item.verification_status === 'verified' && <VerifiedBadge size="sm" />}
                        </div>
                        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                          {item.firm || item.industry || '—'}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed line-clamp-2 flex-1" style={{ color: 'var(--text-secondary)' }}>
                      {item.one_line_description || item.tagline || item.bio || 'No description yet.'}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {item.current_phase && (
                        <span className="badge badge-secondary flex items-center gap-1">
                          <Briefcase className="w-3 h-3" /> {item.current_phase}
                        </span>
                      )}
                      {item.funding_goal && (
                        <span className="badge badge-primary flex items-center gap-1">
                          <DollarSign className="w-3 h-3" />
                          ${Number(item.funding_goal).toLocaleString()}
                        </span>
                      )}
                      {item.completeness_score > 0 && (
                        <span className="badge" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}>
                          {item.completeness_score}% profile
                        </span>
                      )}
                    </div>

                    {user.role === 'investor' && (
                      <button
                        onClick={() => handleMatch(item.id)}
                        disabled={interested.has(item.id)}
                        className="btn-primary w-full py-2 text-sm rounded-md flex items-center justify-center gap-2"
                      >
                        <Heart className={`w-4 h-4 ${interested.has(item.id) ? 'fill-white' : ''}`} />
                        {interested.has(item.id) ? 'Interest Sent' : 'Express Interest'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── STARTUP: Meet Investor section ── */}
        {user.role === 'startup' && (
          <div className="mt-8">
            <MeetInvestorSection />
          </div>
        )}
      </main>
    </div>
  );
}
