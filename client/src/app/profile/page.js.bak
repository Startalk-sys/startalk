'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { User, Clock, ShieldX, CheckCircle, ArrowLeft } from 'lucide-react';

const PHASES = ['Idea', 'Building', 'Ready to Launch', 'Scaling'];

// ── Completeness bar ────────────────────────────────────────────
function CompletenessBar({ score }) {
  const color = score >= 80 ? '#22C55E' : score >= 50 ? '#F59E0B' : 'var(--primary)';
  const label = score >= 80 ? 'Great profile!' : score >= 50 ? 'Almost there' : 'Just getting started';

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)', fontFamily: "'DM Sans', sans-serif" }}>
          Profile completeness
        </span>
        <span className="text-xs font-bold" style={{ color, fontFamily: "'Space Grotesk', sans-serif" }}>
          {score}% — {label}
        </span>
      </div>
      <div className="w-full h-2 rounded-full" style={{ backgroundColor: 'var(--border)' }}>
        <div
          className="h-2 rounded-full transition-all duration-500"
          style={{ width: `${score}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

// ── Field wrapper ───────────────────────────────────────────────
function Field({ label, hint, children }) {
  return (
    <div>
      <label
        className="block text-sm font-semibold mb-1"
        style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}
      >
        {label}
      </label>
      {hint && (
        <p className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>{hint}</p>
      )}
      {children}
    </div>
  );
}

// ── Startup form ────────────────────────────────────────────────
function StartupForm({ initial, onSave, router }) {
  const [form, setForm] = useState({
    name: '',
    one_line_description: '',
    industry: '',
    current_phase: '',
    funding_goal: '',
    pitch_summary: '',
    pitch_video_url: '',
    website: '',
    logo_url: '',
    ...initial,
  });
  const [saving, setSaving] = useState(false);

  // Mirror server completeness formula client-side for live preview
  const calcScore = (f) => {
    const fields = [
      { key: 'name',                weight: 15 },
      { key: 'one_line_description', weight: 15 },
      { key: 'industry',            weight: 10 },
      { key: 'current_phase',       weight: 10 },
      { key: 'funding_goal',        weight: 10 },
      { key: 'pitch_summary',       weight: 25 },
      { key: 'pitch_video_url',     weight: 10 },
      { key: 'website',             weight: 5  },
    ];
    const earned = fields.reduce((sum, { key, weight }) => {
      const val = f[key];
      return sum + (val && String(val).trim() ? weight : 0);
    }, 0);
    return Math.round(earned);
  };

  const score = calcScore(form);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/startups/profile', form);
      onSave(data);
      toast.success('Profile saved!');
      setTimeout(() => { window.location.href = '/dashboard'; }, 400);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <CompletenessBar score={score} />

      <Field label="Startup Name *">
        <input className="input" value={form.name} onChange={set('name')} placeholder="Acme Inc." required />
      </Field>

      <Field label="One-line Description *" hint="Max 160 characters — this is your hook.">
        <input
          className="input"
          value={form.one_line_description}
          onChange={set('one_line_description')}
          placeholder="We help SMBs automate invoicing in under 60 seconds."
          maxLength={160}
        />
        <p className="text-xs mt-1 text-right" style={{ color: 'var(--text-muted)' }}>
          {(form.one_line_description || '').length}/160
        </p>
      </Field>

      <Field label="Industry / Niche">
        <input className="input" value={form.industry} onChange={set('industry')} placeholder="e.g. FinTech, HealthTech, SaaS, EdTech" />
      </Field>

      <Field label="Current Phase">
        <div className="flex flex-wrap gap-2 mt-1">
          {PHASES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setForm({ ...form, current_phase: p })}
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                backgroundColor: form.current_phase === p ? 'var(--primary)' : 'var(--surface)',
                color: form.current_phase === p ? '#ffffff' : 'var(--text-secondary)',
                border: `1px solid ${form.current_phase === p ? 'var(--primary)' : 'var(--border)'}`,
              }}
            >
              {p}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Funding Requirement ($)">
        <input type="number" className="input" value={form.funding_goal} onChange={set('funding_goal')} placeholder="500000" min="0" />
      </Field>

      <Field
        label="Pitch Summary"
        hint="Written pitch preview — what you'd say in your 120-second session. Investors see this before accepting. Counts 25% toward completeness."
      >
        <textarea
          className="input resize-none"
          style={{ height: '120px' }}
          value={form.pitch_summary}
          onChange={set('pitch_summary')}
          placeholder="Describe the problem, your solution, traction so far, and what you're raising for..."
        />
      </Field>

      <Field
        label="Pitch Video URL (optional)"
        hint="Link to a 30-second pitch video on YouTube, Loom, or Google Drive. Counts 10% toward completeness."
      >
        <input
          type="url"
          className="input"
          value={form.pitch_video_url}
          onChange={set('pitch_video_url')}
          placeholder="https://loom.com/share/..."
        />
      </Field>

      <Field label="Website">
        <input type="url" className="input" value={form.website} onChange={set('website')} placeholder="https://yourcompany.com" />
      </Field>

      <button type="submit" disabled={saving} className="btn-primary w-full py-3 rounded-lg">
        {saving ? 'Saving…' : 'Save Profile'}
      </button>
    </form>
  );
}

// ── Investor form ───────────────────────────────────────────────
function InvestorForm({ initial, onSave, router }) {
  const [form, setForm] = useState({
    name: '',
    bio: '',
    firm: '',
    focus_industries: '',
    preferred_stages: [],
    min_investment: '',
    max_investment: '',
    meetings_per_day: 3,
    linkedin_url: '',
    investment_background: '',
    ...initial,
    focus_industries: Array.isArray(initial?.focus_industries)
      ? initial.focus_industries.join(', ')
      : (initial?.focus_industries || ''),
    preferred_stages: Array.isArray(initial?.preferred_stages)
      ? initial.preferred_stages
      : [],
  });
  const [saving, setSaving] = useState(false);

  const togglePhase = (phase) => {
    const current = form.preferred_stages || [];
    const next = current.includes(phase)
      ? current.filter((p) => p !== phase)
      : [...current, phase];
    setForm({ ...form, preferred_stages: next });
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        focus_industries: form.focus_industries.split(',').map((s) => s.trim()).filter(Boolean),
        meetings_per_day: parseInt(form.meetings_per_day, 10),
      };
      const { data } = await api.put('/investors/profile', payload);
      onSave(data);
      toast.success('Profile saved!');
      setTimeout(() => { window.location.href = '/dashboard'; }, 400);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      <Field label="Full Name *">
        <input className="input" value={form.name} onChange={set('name')} placeholder="Jane Smith" required />
      </Field>

      <Field label="Bio" hint="Your investment philosophy and background.">
        <textarea className="input resize-none" style={{ height: '96px' }} value={form.bio} onChange={set('bio')} placeholder="I focus on pre-seed B2B SaaS with strong founding teams..." />
      </Field>

      <Field label="Firm / Fund">
        <input className="input" value={form.firm} onChange={set('firm')} placeholder="Accel Partners" />
      </Field>

      <Field label="Investment Niche / Industry Focus" hint="Comma-separated. e.g. SaaS, FinTech, HealthTech">
        <input className="input" value={form.focus_industries} onChange={set('focus_industries')} placeholder="SaaS, FinTech, HealthTech" />
      </Field>

      <Field label="Preferred Startup Phases" hint="Select all phases you're open to investing in.">
        <div className="flex flex-wrap gap-2 mt-1">
          {PHASES.map((p) => {
            const active = (form.preferred_stages || []).includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => togglePhase(p)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  backgroundColor: active ? 'var(--primary)' : 'var(--surface)',
                  color: active ? '#ffffff' : 'var(--text-secondary)',
                  border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                }}
              >
                {p}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Min Investment ($)">
          <input type="number" className="input" value={form.min_investment} onChange={set('min_investment')} placeholder="50000" min="0" />
        </Field>
        <Field label="Max Investment ($)">
          <input type="number" className="input" value={form.max_investment} onChange={set('max_investment')} placeholder="500000" min="0" />
        </Field>
      </div>

      <Field label="LinkedIn Profile URL">
        <input type="url" className="input" value={form.linkedin_url} onChange={set('linkedin_url')} placeholder="https://linkedin.com/in/yourname" />
      </Field>

      <Field
        label="Investment Background"
        hint="Reviewed by admin for verification. Describe your experience and past deals."
      >
        <textarea
          className="input resize-none"
          style={{ height: '96px' }}
          value={form.investment_background}
          onChange={set('investment_background')}
          placeholder="5 years investing in pre-seed SaaS. Previously led deals at..."
        />
      </Field>

      <button type="submit" disabled={saving} className="btn-primary w-full py-3 rounded-lg">
        {saving ? 'Saving…' : 'Save Profile'}
      </button>
    </form>
  );
}

// ── Newbie form ─────────────────────────────────────────────────
const ASPIRATION_OPTIONS = [
  { value: 'investor', label: 'Become an Investor' },
  { value: 'startup', label: 'Build a Startup' },
];

function NewbieForm({ initial, onSave, router }) {
  const [form, setForm] = useState({
    name: '',
    interested_fields: '',
    aspiration: '',
    bio: '',
    education: '',
    past_experience: '',
    previous_projects: '',
    ...initial,
  });
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/newbies/profile/me', form);
      onSave(data);
      toast.success('Profile saved!');
      setTimeout(() => { window.location.href = '/dashboard'; }, 400);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      <Field label="Your Name *">
        <input className="input" value={form.name} onChange={set('name')} placeholder="Alex Johnson" required />
      </Field>

      <Field label="Interested Fields" hint="What industries or topics excite you? Comma-separated. e.g. FinTech, AI, HealthTech">
        <input className="input" value={form.interested_fields} onChange={set('interested_fields')} placeholder="FinTech, AI, HealthTech" />
      </Field>

      <Field label="What do you want to become?">
        <div className="flex gap-3 mt-1">
          {ASPIRATION_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setForm({ ...form, aspiration: value })}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                backgroundColor: form.aspiration === value ? 'var(--primary)' : 'var(--surface)',
                color: form.aspiration === value ? '#ffffff' : 'var(--text-secondary)',
                border: `1px solid ${form.aspiration === value ? 'var(--primary)' : 'var(--border)'}`,
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="About Yourself" hint="Describe who you are, what you're looking to learn, and why you're here.">
        <textarea
          className="input resize-none"
          style={{ height: '110px' }}
          value={form.bio}
          onChange={set('bio')}
          placeholder="I'm passionate about technology entrepreneurship and want to learn how startups get funded..."
        />
      </Field>

      <Field label="Education (optional)" hint="Degrees, courses, or certifications relevant to your interests.">
        <textarea
          className="input resize-none"
          style={{ height: '80px' }}
          value={form.education}
          onChange={set('education')}
          placeholder="BSc Computer Science, Stanford University (2023)"
        />
      </Field>

      <Field label="Past Experience (optional)" hint="Work history, internships, or relevant roles.">
        <textarea
          className="input resize-none"
          style={{ height: '80px' }}
          value={form.past_experience}
          onChange={set('past_experience')}
          placeholder="Software engineering intern at XYZ Corp, 2022..."
        />
      </Field>

      <Field label="Previous Projects (optional)" hint="Side projects, open-source work, or ventures you've been part of.">
        <textarea
          className="input resize-none"
          style={{ height: '80px' }}
          value={form.previous_projects}
          onChange={set('previous_projects')}
          placeholder="Built a personal finance app with 500 users, contributed to open-source..."
        />
      </Field>

      <button type="submit" disabled={saving} className="btn-primary w-full py-3 rounded-lg">
        {saving ? 'Saving…' : 'Save Profile'}
      </button>
    </form>
  );
}

// ── Page ────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    const endpoint =
      user.role === 'startup' ? '/startups/profile/me' :
      user.role === 'investor' ? '/investors/profile/me' :
      '/newbies/profile/me';
    api.get(endpoint)
      .then((r) => setProfile(r.data))
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [user]);

  if (loading || !user) return null;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">

        {/* Back to dashboard */}
        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-1.5 text-sm mb-5 btn-ghost px-2 py-1 rounded-lg"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </button>

        {/* Instagram-style profile header */}
        <div className="flex items-center gap-5 mb-6">
          <div
            className="avatar w-20 h-20 text-2xl font-bold flex items-center justify-center flex-shrink-0"
            style={{
              backgroundColor: 'var(--primary-100)',
              color: 'var(--primary)',
              fontFamily: "'Space Grotesk', sans-serif",
            }}
          >
            {profile?.name?.[0]?.toUpperCase() || <User className="w-8 h-8" />}
          </div>
          <div>
            <h1
              className="text-xl font-bold"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
            >
              {profile?.name || 'Your Profile'}
            </h1>
            <p className="text-sm capitalize" style={{ color: 'var(--text-secondary)' }}>
              {user.role} · {user.email}
            </p>

            {/* Status badges */}
            <div className="flex flex-wrap gap-2 mt-2">
              {!profile && (
                <span className="badge badge-warning">Profile incomplete</span>
              )}
              {user.role === 'startup' && profile && (
                <span
                  className="badge"
                  style={{
                    backgroundColor: profile.completeness_score >= 80 ? '#dcfce7' : profile.completeness_score >= 50 ? '#fef9c3' : 'var(--primary-100)',
                    color: profile.completeness_score >= 80 ? '#16a34a' : profile.completeness_score >= 50 ? '#a16207' : 'var(--primary)',
                  }}
                >
                  <CheckCircle className="w-3 h-3 mr-1" />
                  {profile.completeness_score}% complete
                </span>
              )}
              {user.role === 'investor' && profile?.verification_status === 'verified' && (
                <VerifiedBadge size="md" showLabel />
              )}
              {user.role === 'investor' && profile?.verification_status === 'pending_verification' && (
                <span className="badge badge-warning inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Verification pending (up to 24h)
                </span>
              )}
              {user.role === 'investor' && profile?.verification_status === 'rejected' && (
                <span className="badge badge-error inline-flex items-center gap-1">
                  <ShieldX className="w-3 h-3" /> Verification rejected
                  {profile.admin_notes && ` — ${profile.admin_notes}`}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="divider mb-6" />

        <h2
          className="text-base font-bold mb-5"
          style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
        >
          {profile ? 'Edit profile' : 'Complete your profile'}
        </h2>

        {fetching ? (
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-10 rounded-lg" />
            ))}
          </div>
        ) : user.role === 'startup' ? (
          <StartupForm initial={profile || {}} onSave={setProfile} router={router} />
        ) : user.role === 'investor' ? (
          <InvestorForm initial={profile || {}} onSave={setProfile} router={router} />
        ) : (
          <NewbieForm initial={profile || {}} onSave={setProfile} router={router} />
        )}
      </main>
    </div>
  );
}
