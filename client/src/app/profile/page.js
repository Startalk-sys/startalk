'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { compressImage } from '@/lib/compressImage';
import {
  User, Clock, ShieldX, CheckCircle, ArrowLeft, Edit2,
  Star, Video, GitMerge, Globe, Linkedin,
  TrendingUp, Lightbulb, Camera, Lock, Eye, EyeOff,
} from 'lucide-react';
import Reveal from '@/components/Reveal';

const PHASES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

function CompletenessBar({ score }) {
  const color = score >= 80 ? '#22C55E' : score >= 50 ? '#F59E0B' : 'var(--primary)';
  const label = score >= 80 ? 'Great profile!' : score >= 50 ? 'Almost there' : 'Just getting started';
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>Profile completeness</span>
        <span className="text-xs font-bold" style={{ color, fontFamily: "'Space Grotesk', sans-serif" }}>{score}% — {label}</span>
      </div>
      <div className="w-full h-2 rounded-full" style={{ backgroundColor: 'var(--border)' }}>
        <div className="h-2 rounded-full transition-all duration-500" style={{ width: score + '%', backgroundColor: color }} />
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>{label}</label>
      {hint && <p className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>{hint}</p>}
      {children}
    </div>
  );
}

function MiniSparkline({ data, color }) {
  const h = 20, w = 100;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 2) - 1;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full mt-1.5" style={{ height: '16px' }} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color || 'var(--primary)'} strokeWidth="2.5"
        strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
    </svg>
  );
}

function StatTile({ icon: Icon, label, value, color, trend }) {
  return (
    <div className="card flex flex-col items-center py-4 gap-1 overflow-hidden">
      <Icon className="w-5 h-5 mb-1" style={{ color: color || 'var(--primary)' }} />
      <span className="text-xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{value ?? 0}</span>
      <span className="text-[11px] text-center" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>{label}</span>
      {trend && <MiniSparkline data={trend} color={color} />}
    </div>
  );
}

function Stars({ value }) {
  if (!value) return <span className="text-xs" style={{ color: 'var(--text-muted)' }}>No rating yet</span>;
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((n) => (
        <Star key={n} className="w-3.5 h-3.5" fill={n <= Math.round(value) ? '#F59E0B' : 'none'} stroke="#F59E0B" />
      ))}
      <span className="text-xs ml-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>{value}</span>
    </span>
  );
}

function ReviewCard({ review, role }) {
  const score = role === 'startup' ? review.overall_founder : review.overall_investor;
  return (
    <div className="card space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{review.reviewer_name || 'Anonymous'}</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{review.reviewer_detail || ''}</p>
        </div>
        <Stars value={score} />
      </div>
      {review.comment && <p className="text-sm italic" style={{ color: 'var(--text-secondary)' }}>"{review.comment}"</p>}
      <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{new Date(review.created_at).toLocaleDateString()}</p>
    </div>
  );
}

// ── CHANGE PASSWORD ───────────────────────────────────────────────
function ChangePasswordSection() {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [show, setShow] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggle = (k) => setShow(s => ({ ...s, [k]: !s[k] }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm) { toast.error('Passwords do not match'); return; }
    if (form.new_password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setSaving(true);
    try {
      await api.post('/auth/change-password', { current_password: form.current_password, new_password: form.new_password });
      toast.success('Password changed!');
      setForm({ current_password: '', new_password: '', confirm: '' });
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to change password'); }
    finally { setSaving(false); }
  };

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <Lock className="w-4 h-4" style={{ color: 'var(--primary)' }} />
        <h3 className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Change Password</h3>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        {[
          { key: 'current_password', label: 'Current Password' },
          { key: 'new_password',     label: 'New Password' },
          { key: 'confirm',          label: 'Confirm New Password' },
        ].map(({ key, label }) => (
          <div key={key} className="relative">
            <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</label>
            <div className="relative">
              <input
                type={show[key] ? 'text' : 'password'}
                className="input pr-10"
                value={form[key]}
                onChange={set(key)}
                required
                minLength={key !== 'current_password' ? 8 : undefined}
              />
              <button type="button" onClick={() => toggle(key)}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
                {show[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ))}
        <button type="submit" disabled={saving} className="btn-primary w-full py-2.5 rounded-lg text-sm">
          {saving ? 'Saving…' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}

// ── STARTUP FORM ──────────────────────────────────────────────────
function StartupForm({ initial, onSave }) {
  const [form, setForm] = useState({
    name: '', one_line_description: '', industry: '', current_phase: '',
    funding_goal: '', pitch_summary: '', pitch_video_url: '', website: '', logo_url: '',
    ...initial,
  });
  const [saving, setSaving] = useState(false);
  const calcScore = (f) => {
    const fields = [
      { key: 'name', weight: 15 }, { key: 'one_line_description', weight: 15 },
      { key: 'industry', weight: 10 }, { key: 'current_phase', weight: 10 },
      { key: 'funding_goal', weight: 10 }, { key: 'pitch_summary', weight: 25 },
      { key: 'pitch_video_url', weight: 10 }, { key: 'website', weight: 5 },
    ];
    return Math.round(fields.reduce((s, { key, weight }) => s + (f[key] && String(f[key]).trim() ? weight : 0), 0));
  };
  const score = calcScore(form);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const { data } = await api.put('/startups/profile', form);
      onSave(data); toast.success('Profile saved!');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
    finally { setSaving(false); }
  };
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <CompletenessBar score={score} />
      <Field label="Startup Name *"><input className="input" value={form.name} onChange={set('name')} placeholder="Acme Inc." required /></Field>
      <Field label="One-line Description *" hint="Max 160 characters.">
        <input className="input" value={form.one_line_description} onChange={set('one_line_description')} placeholder="We help SMBs automate invoicing in under 60 seconds." maxLength={160} />
        <p className="text-xs mt-1 text-right" style={{ color: 'var(--text-muted)' }}>{(form.one_line_description || '').length}/160</p>
      </Field>
      <Field label="Industry / Niche"><input className="input" value={form.industry} onChange={set('industry')} placeholder="e.g. FinTech, HealthTech, SaaS" /></Field>
      <Field label="Current Phase">
        <div className="flex flex-wrap gap-2 mt-1">
          {PHASES.map((p) => (
            <button key={p} type="button" onClick={() => setForm({ ...form, current_phase: p })}
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={{ backgroundColor: form.current_phase === p ? 'var(--primary)' : 'var(--surface)', color: form.current_phase === p ? '#fff' : 'var(--text-secondary)', border: '1px solid ' + (form.current_phase === p ? 'var(--primary)' : 'var(--border)') }}>
              {p}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Funding Requirement ($)"><input type="number" className="input" value={form.funding_goal} onChange={set('funding_goal')} placeholder="500000" min="0" /></Field>
      <Field label="Pitch Summary" hint="Counts 25% toward completeness.">
        <textarea className="input resize-none" style={{ height: '120px' }} value={form.pitch_summary} onChange={set('pitch_summary')} placeholder="Describe the problem, solution, traction, and what you're raising for..." />
      </Field>
      <Field label="Pitch Video URL" hint="Counts 10% toward completeness.">
        <input type="url" className="input" value={form.pitch_video_url} onChange={set('pitch_video_url')} placeholder="https://loom.com/share/..." />
      </Field>
      <Field label="Website"><input type="url" className="input" value={form.website} onChange={set('website')} placeholder="https://yourcompany.com" /></Field>
      <button type="submit" disabled={saving} className="btn-primary w-full py-3 rounded-lg">{saving ? 'Saving...' : 'Save Profile'}</button>
    </form>
  );
}

// ── INVESTOR FORM ─────────────────────────────────────────────────
function InvestorForm({ initial, onSave }) {
  const [form, setForm] = useState({
    name: '', bio: '', firm: '', focus_industries: '', preferred_stages: [],
    min_investment: '', max_investment: '', meetings_per_day: 3, linkedin_url: '', investment_background: '',
    ...initial,
    focus_industries: Array.isArray(initial?.focus_industries) ? initial.focus_industries.join(', ') : (initial?.focus_industries || ''),
    preferred_stages: Array.isArray(initial?.preferred_stages) ? initial.preferred_stages : [],
  });
  const [saving, setSaving] = useState(false);
  const togglePhase = (phase) => {
    const next = form.preferred_stages.includes(phase) ? form.preferred_stages.filter((p) => p !== phase) : [...form.preferred_stages, phase];
    setForm({ ...form, preferred_stages: next });
  };
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { ...form, focus_industries: form.focus_industries.split(',').map((s) => s.trim()).filter(Boolean), meetings_per_day: parseInt(form.meetings_per_day, 10) };
      const { data } = await api.put('/investors/profile', payload);
      onSave(data); toast.success('Profile saved!');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
    finally { setSaving(false); }
  };
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Full Name *"><input className="input" value={form.name} onChange={set('name')} placeholder="Jane Smith" required /></Field>
      <Field label="Bio"><textarea className="input resize-none" style={{ height: '96px' }} value={form.bio} onChange={set('bio')} placeholder="I focus on pre-seed B2B SaaS..." /></Field>
      <Field label="Firm / Fund"><input className="input" value={form.firm} onChange={set('firm')} placeholder="Accel Partners" /></Field>
      <Field label="Industry Focus" hint="Comma-separated."><input className="input" value={form.focus_industries} onChange={set('focus_industries')} placeholder="SaaS, FinTech, HealthTech" /></Field>
      <Field label="Preferred Startup Phases">
        <div className="flex flex-wrap gap-2 mt-1">
          {PHASES.map((p) => {
            const active = form.preferred_stages.includes(p);
            return (
              <button key={p} type="button" onClick={() => togglePhase(p)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{ backgroundColor: active ? 'var(--primary)' : 'var(--surface)', color: active ? '#fff' : 'var(--text-secondary)', border: '1px solid ' + (active ? 'var(--primary)' : 'var(--border)') }}>
                {p}
              </button>
            );
          })}
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Min Investment ($)"><input type="number" className="input" value={form.min_investment} onChange={set('min_investment')} placeholder="50000" min="0" /></Field>
        <Field label="Max Investment ($)"><input type="number" className="input" value={form.max_investment} onChange={set('max_investment')} placeholder="500000" min="0" /></Field>
      </div>
      <Field label="LinkedIn URL"><input type="url" className="input" value={form.linkedin_url} onChange={set('linkedin_url')} placeholder="https://linkedin.com/in/yourname" /></Field>
      <Field label="Investment Background" hint="Reviewed by admin for verification.">
        <textarea className="input resize-none" style={{ height: '96px' }} value={form.investment_background} onChange={set('investment_background')} placeholder="5 years investing in pre-seed SaaS..." />
      </Field>
      <button type="submit" disabled={saving} className="btn-primary w-full py-3 rounded-lg">{saving ? 'Saving...' : 'Save Profile'}</button>
    </form>
  );
}

// ── NEWBIE FORM ───────────────────────────────────────────────────
function NewbieForm({ initial, onSave }) {
  const [form, setForm] = useState({
    name: '', interested_fields: '', aspiration: '', bio: '',
    education: '', past_experience: '', previous_projects: '',
    ...initial,
  });
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const { data } = await api.put('/newbies/profile/me', form);
      onSave(data); toast.success('Profile saved!');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
    finally { setSaving(false); }
  };
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Your Name *"><input className="input" value={form.name} onChange={set('name')} placeholder="Alex Johnson" required /></Field>
      <Field label="Interested Fields" hint="Comma-separated."><input className="input" value={form.interested_fields} onChange={set('interested_fields')} placeholder="FinTech, AI, HealthTech" /></Field>
      <Field label="What do you want to become?">
        <div className="flex gap-3 mt-1">
          {[{ value: 'investor', label: 'Become an Investor' }, { value: 'startup', label: 'Build a Startup' }].map(({ value, label }) => (
            <button key={value} type="button" onClick={() => setForm({ ...form, aspiration: value })}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={{ backgroundColor: form.aspiration === value ? 'var(--primary)' : 'var(--surface)', color: form.aspiration === value ? '#fff' : 'var(--text-secondary)', border: '1px solid ' + (form.aspiration === value ? 'var(--primary)' : 'var(--border)') }}>
              {label}
            </button>
          ))}
        </div>
      </Field>
      <Field label="About Yourself"><textarea className="input resize-none" style={{ height: '110px' }} value={form.bio} onChange={set('bio')} placeholder="I'm passionate about technology entrepreneurship..." /></Field>
      <Field label="Education"><textarea className="input resize-none" style={{ height: '80px' }} value={form.education} onChange={set('education')} placeholder="BSc Computer Science, Stanford (2023)" /></Field>
      <Field label="Past Experience"><textarea className="input resize-none" style={{ height: '80px' }} value={form.past_experience} onChange={set('past_experience')} placeholder="Software engineering intern at XYZ Corp..." /></Field>
      <Field label="Previous Projects"><textarea className="input resize-none" style={{ height: '80px' }} value={form.previous_projects} onChange={set('previous_projects')} placeholder="Built a personal finance app with 500 users..." /></Field>
      <button type="submit" disabled={saving} className="btn-primary w-full py-3 rounded-lg">{saving ? 'Saving...' : 'Save Profile'}</button>
    </form>
  );
}

// ── STARTUP VIEW ──────────────────────────────────────────────────
function StartupView({ profile, stats, reviews }) {
  return (
    <div className="space-y-6">
      <CompletenessBar score={profile.completeness_score || 0} />
      <Reveal direction="up" delay={0}>
      <div className="grid grid-cols-3 gap-3">
        <StatTile icon={Video}    label="Pitch Sessions" value={stats?.sessions?.total || 0} trend={[1,2,3,5,4,7,8]} />
        <StatTile icon={GitMerge} label="Matches"        value={stats?.matches?.total || 0}  color="#8B5CF6" trend={[0,1,1,2,3,2,4]} />
        <StatTile icon={Star}     label="Reviews"        value={stats?.reviews?.total || 0}   color="#F59E0B" trend={[0,0,1,2,1,3,2]} />
      </div>
      </Reveal>
      <Reveal direction="up" delay={80}>
      <div className="card space-y-3">
        {profile.one_line_description && <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{profile.one_line_description}</p>}
        <div className="flex flex-wrap gap-2">
          {profile.industry && <span className="badge badge-info">{profile.industry}</span>}
          {profile.current_phase && <span className="badge" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}>{profile.current_phase}</span>}
          {profile.funding_goal && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Raising $ + '{Number(profile.funding_goal).toLocaleString()}' + </span>}
        </div>
        {profile.pitch_summary && (
          <div>
            <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>PITCH SUMMARY</p>
            <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{profile.pitch_summary}</p>
          </div>
        )}
        {profile.website && (
          <a href={profile.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--primary)' }}>
            <Globe className="w-3.5 h-3.5" /> {profile.website.replace(/^https?:\/\//, '')}
          </a>
        )}
      </div>
      </Reveal>
      {stats?.reviews?.total > 0 && (
        <Reveal direction="up" delay={0}>
        <div className="card space-y-2">
          <p className="text-sm font-bold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Investor Ratings</p>
          {[
            { label: 'Pitch Clarity', value: stats.reviews.avg_clarity },
            { label: 'Honesty',       value: stats.reviews.avg_honesty },
            { label: 'Preparation',   value: stats.reviews.avg_preparation },
            { label: 'Overall',       value: stats.reviews.avg_overall },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
              <Stars value={value} />
            </div>
          ))}
        </div>
        </Reveal>
      )}
      {reviews.length > 0 && (
        <Reveal direction="up" delay={0}>
        <div className="space-y-3">
          <p className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Reviews ({reviews.length})</p>
          {reviews.map((r) => <ReviewCard key={r.id} review={r} role="startup" />)}
        </div>
        </Reveal>
      )}
    </div>
  );
}

// ── INVESTOR VIEW ─────────────────────────────────────────────────
function InvestorView({ profile, stats, reviews }) {
  const industries = Array.isArray(profile.focus_industries)
    ? profile.focus_industries
    : (profile.focus_industries || '').split(',').map((s) => s.trim()).filter(Boolean);
  return (
    <div className="space-y-6">
      <Reveal direction="up" delay={0}>
      <div className="grid grid-cols-3 gap-3">
        <StatTile icon={Video}    label="Startups Pitched" value={stats?.sessions?.total || 0} trend={[2,4,3,6,5,8,9]} />
        <StatTile icon={GitMerge} label="Matches"          value={stats?.matches?.total || 0}  color="#8B5CF6" trend={[0,1,2,1,3,4,3]} />
        <StatTile icon={Star}     label="Reviews"          value={stats?.reviews?.total || 0}   color="#F59E0B" trend={[0,1,1,2,2,3,4]} />
      </div>
      </Reveal>
      <Reveal direction="up" delay={80}>
      <div className="card space-y-3">
        {profile.bio && <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{profile.bio}</p>}
        {industries.length > 0 && <div className="flex flex-wrap gap-2">{industries.map((ind) => <span key={ind} className="badge badge-info">{ind}</span>)}</div>}
        {profile.preferred_stages?.length > 0 && (
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>PREFERS STAGE</p>
            <div className="flex flex-wrap gap-1.5">
              {profile.preferred_stages.map((s) => <span key={s} className="badge" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}>{s}</span>)}
            </div>
          </div>
        )}
        {(profile.min_investment || profile.max_investment) && (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>Ticket size: </span>
            $ + '{Number(profile.min_investment || 0).toLocaleString()}' +  -- $ + '{Number(profile.max_investment || 0).toLocaleString()}' + 
          </p>
        )}
        {profile.linkedin_url && (
          <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--primary)' }}>
            <Linkedin className="w-3.5 h-3.5" /> LinkedIn
          </a>
        )}
      </div>
      </Reveal>
      {stats?.reviews?.total > 0 && (
        <Reveal direction="up" delay={0}>
        <div className="card space-y-2">
          <p className="text-sm font-bold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Founder Ratings</p>
          {[
            { label: 'Punctuality',      value: stats.reviews.avg_punctuality },
            { label: 'Respectfulness',   value: stats.reviews.avg_respect },
            { label: 'Decision Clarity', value: stats.reviews.avg_clarity },
            { label: 'Overall',          value: stats.reviews.avg_overall },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
              <Stars value={value} />
            </div>
          ))}
        </div>
        </Reveal>
      )}
      {reviews.length > 0 && (
        <Reveal direction="up" delay={0}>
        <div className="space-y-3">
          <p className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>Reviews ({reviews.length})</p>
          {reviews.map((r) => <ReviewCard key={r.id} review={r} role="investor" />)}
        </div>
        </Reveal>
      )}
    </div>
  );
}

// ── NEWBIE VIEW ───────────────────────────────────────────────────
function NewbieView({ profile }) {
  return (
    <div className="space-y-5">
      <div className="card space-y-3">
        {profile.aspiration && (
          <div className="flex items-center gap-2">
            {profile.aspiration === 'investor' ? <TrendingUp className="w-4 h-4" style={{ color: 'var(--primary)' }} /> : <Lightbulb className="w-4 h-4" style={{ color: 'var(--primary)' }} />}
            <span className="text-sm font-semibold" style={{ color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
              Goal: {profile.aspiration === 'investor' ? 'Become an Investor' : 'Build a Startup'}
            </span>
          </div>
        )}
        {profile.bio && <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{profile.bio}</p>}
        {profile.interested_fields && (
          <div className="flex flex-wrap gap-1.5">
            {profile.interested_fields.split(',').map((f) => f.trim()).filter(Boolean).map((f) => <span key={f} className="badge badge-info">{f}</span>)}
          </div>
        )}
      </div>
      {profile.education && <div className="card"><p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>EDUCATION</p><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{profile.education}</p></div>}
      {profile.past_experience && <div className="card"><p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>EXPERIENCE</p><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{profile.past_experience}</p></div>}
      {profile.previous_projects && <div className="card"><p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>PROJECTS</p><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{profile.previous_projects}</p></div>}
    </div>
  );
}

// ── Avatar with upload button ─────────────────────────────────────
function AvatarUpload({ photoUrl, name, onUploaded }) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error('Photo too large (max 20MB)'); return; }
    e.target.value = '';
    setUploading(true);
    try {
      const compressed = await compressImage(file);
      await api.put('/auth/photo', { photo_url: compressed });
      onUploaded(compressed);
      toast.success('Photo updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload photo');
    } finally { setUploading(false); }
  };

  return (
    <div className="relative flex-shrink-0 cursor-pointer" onClick={()=>fileRef.current?.click()}>
      <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={pick}/>
      <div className="avatar w-20 h-20 flex items-center justify-center overflow-hidden"
        style={{ backgroundColor: 'var(--primary-100)', fontFamily:"'Space Grotesk',sans-serif" }}>
        {photoUrl ? (
          <img src={photoUrl} alt="profile" className="w-full h-full object-cover"/>
        ) : (
          <span className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>
            {name?.[0]?.toUpperCase() || <User className="w-8 h-8"/>}
          </span>
        )}
      </div>
      <div className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center shadow-sm"
        style={{ backgroundColor: 'var(--primary)', border: '2px solid var(--card)' }}>
        {uploading
          ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"/>
          : <Camera className="w-3.5 h-3.5 text-white"/>}
      </div>
    </div>
  );
}

// ── PAGE ──────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [profile, setProfile]   = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [stats, setStats]       = useState(null);
  const [reviews, setReviews]   = useState([]);
  const [fetching, setFetching] = useState(true);
  const [editing, setEditing]   = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    const endpoint =
      user.role === 'startup'  ? '/startups/profile/me' :
      user.role === 'investor' ? '/investors/profile/me' :
      '/newbies/profile/me';
    const statsEndpoint =
      user.role === 'startup'  ? '/startups/stats/me' :
      user.role === 'investor' ? '/investors/stats/me' :
      null;
    Promise.all([
      api.get(endpoint).catch(() => ({ data: null })),
      statsEndpoint ? api.get(statsEndpoint).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
      api.get('/reviews/received').catch(() => ({ data: [] })),
      api.get('/auth/photo').catch(() => ({ data: { photo_url: null } })),
    ]).then(([profileRes, statsRes, reviewsRes, photoRes]) => {
      setProfile(profileRes.data);
      setStats(statsRes.data);
      setReviews(reviewsRes.data || []);
      setPhotoUrl(photoRes.data?.photo_url || profileRes.data?.photo_url || null);
      if (!profileRes.data) setEditing(true);
    }).finally(() => setFetching(false));
  }, [user]);

  const handleSave = (data) => { setProfile(data); setEditing(false); };

  if (loading || !user) return null;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => router.push('/dashboard')} className="flex items-center gap-1.5 text-sm mb-5 btn-ghost px-2 py-1 rounded-lg" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </button>

        <div className="flex items-center gap-4 mb-6">
          <AvatarUpload
            photoUrl={photoUrl}
            name={profile?.name || user?.email}
            onUploaded={(url) => setPhotoUrl(url)}
          />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              {profile?.name || user.email}
            </h1>
            <p className="text-sm capitalize" style={{ color: 'var(--text-secondary)' }}>{user.role} · {user.email}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {user.role === 'startup' && profile && (
                <span className="badge" style={{ backgroundColor: profile.completeness_score >= 80 ? '#dcfce7' : profile.completeness_score >= 50 ? '#fef9c3' : 'var(--primary-100)', color: profile.completeness_score >= 80 ? '#16a34a' : profile.completeness_score >= 50 ? '#a16207' : 'var(--primary)' }}>
                  <CheckCircle className="w-3 h-3 mr-1" />{profile.completeness_score}% complete
                </span>
              )}
              {user.role === 'investor' && profile?.verification_status === 'verified' && <VerifiedBadge size="md" showLabel />}
              {user.role === 'investor' && profile?.verification_status === 'pending_verification' && (
                <span className="badge badge-warning inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Pending verification</span>
              )}
              {user.role === 'investor' && profile?.verification_status === 'rejected' && (
                <span className="badge badge-error inline-flex items-center gap-1"><ShieldX className="w-3 h-3" /> Rejected</span>
              )}
            </div>
          </div>
          {profile && !fetching && (
            <button onClick={() => setEditing((v) => !v)} className="btn-secondary flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg flex-shrink-0">
              {editing ? 'Cancel' : <><Edit2 className="w-3.5 h-3.5" /> Edit</>}
            </button>
          )}
        </div>

        <div className="divider mb-6" />

        {fetching ? (
          <div className="space-y-4">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-12 rounded-lg" />)}</div>
        ) : editing ? (
          <>
            <h2 className="text-base font-bold mb-5" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              {profile ? 'Edit Profile' : 'Complete your profile'}
            </h2>
            {user.role === 'startup'  && <StartupForm  initial={profile || {}} onSave={handleSave} />}
            {user.role === 'investor' && <InvestorForm initial={profile || {}} onSave={handleSave} />}
            {user.role === 'newbie'   && <NewbieForm   initial={profile || {}} onSave={handleSave} />}
          </>
        ) : profile ? (
          <>
            {user.role === 'startup'  && <StartupView  profile={profile} stats={stats} reviews={reviews} />}
            {user.role === 'investor' && <InvestorView profile={profile} stats={stats} reviews={reviews} />}
            {user.role === 'newbie'   && <NewbieView   profile={profile} />}
            <div className="mt-6"><ChangePasswordSection /></div>
          </>
        ) : (
          <div className="text-center py-12">
            <User className="w-12 h-12 mx-auto mb-3 opacity-30" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>Your profile is empty. Fill it in to get matched.</p>
            <button onClick={() => setEditing(true)} className="btn-primary px-6 py-2.5 rounded-lg">Complete Profile</button>
          </div>
        )}
      </main>
    </div>
  );
}
