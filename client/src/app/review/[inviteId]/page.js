'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Star, Send, Lock } from 'lucide-react';

const INVESTOR_CRITERIA = [
  { key: 'pitch_clarity',   label: 'Pitch Clarity & Quality',         desc: 'How clear and compelling was the pitch?' },
  { key: 'honesty',         label: 'Honesty About Stage & Funding',   desc: 'Were they transparent about where they are?' },
  { key: 'preparation',     label: 'Preparation & Confidence',        desc: 'Were they well-prepared and confident?' },
  { key: 'overall_founder', label: 'Overall Impression',              desc: 'Your overall rating of this founder.' },
];

const FOUNDER_CRITERIA = [
  { key: 'punctuality',      label: 'Punctuality & Presence',   desc: 'Were they on time and fully present?' },
  { key: 'respectfulness',   label: 'Respectfulness',           desc: 'Were they respectful throughout?' },
  { key: 'clarity_decision', label: 'Clarity of Decision',      desc: 'Was their decision (invite/pass) clearly communicated?' },
  { key: 'overall_investor', label: 'Overall Professionalism',  desc: 'Your overall rating of this investor.' },
];

function starColor(rating) {
  if (rating <= 2) return '#EF4444'; // red
  if (rating === 3) return '#EAB308'; // yellow
  return '#22C55E';                   // green
}

function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;
  const color = active ? starColor(active) : 'var(--border)';
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className="transition-transform hover:scale-110"
        >
          <Star
            className="w-7 h-7"
            style={{
              fill:   active >= star ? color : 'transparent',
              color:  active >= star ? color : 'var(--border)',
              transition: 'all 0.15s',
            }}
          />
        </button>
      ))}
    </div>
  );
}

export default function ReviewPage() {
  const { inviteId } = useParams();
  const { user, loading } = useAuth();
  const router = useRouter();

  const [pending, setPending]     = useState(null);
  const [ratings, setRatings]     = useState({});
  const [comment, setComment]     = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fetching, setFetching]   = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const fetchPending = useCallback(async () => {
    try {
      const { data } = await api.get('/reviews/pending');
      const match = data.find((r) => r.invite_id === inviteId);
      if (!match) {
        toast('No review needed for this session.');
        router.push('/dashboard');
        return;
      }
      setPending(match);
    } catch {
      toast.error('Failed to load review');
    } finally {
      setFetching(false);
    }
  }, [inviteId, router]);

  useEffect(() => { if (user) fetchPending(); }, [user, fetchPending]);

  const criteria = pending?.reviewer_role === 'investor' ? INVESTOR_CRITERIA : FOUNDER_CRITERIA;
  const allRated = criteria.every((c) => ratings[c.key] >= 1);

  const handleSubmit = async () => {
    if (!allRated) {
      toast.error('Please rate all criteria before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/reviews/${inviteId}`, { ratings, comment: comment.trim() || undefined });
      toast.success('Review submitted!');
      // Check if there are more pending reviews
      const { data } = await api.get('/reviews/pending');
      if (data.length > 0) {
        router.push(`/review/${data[0].invite_id}`);
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user || fetching) return null;
  if (!pending) return null;

  const reviewingRole = pending.reviewer_role === 'investor' ? 'founder' : 'investor';

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-lg mx-auto px-4 py-8">

        {/* Header */}
        <div className="card p-6 mb-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--primary-100)' }}>
              <Star className="w-5 h-5" style={{ color: 'var(--primary)' }} />
            </div>
            <div>
              <h1 className="text-xl font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                Rate your session
              </h1>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Reviewing {reviewingRole}: <strong>{pending.reviewee_name || 'Unknown'}</strong>
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-2 mt-3 px-3 py-2 rounded-lg text-xs"
            style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}
          >
            <Lock className="w-3.5 h-3.5 flex-shrink-0" />
            Your next session is locked until you submit this review.
          </div>
        </div>

        {/* Star ratings */}
        <div className="card p-6 mb-4 space-y-6">
          {criteria.map(({ key, label, desc }) => (
            <div key={key}>
              <div className="flex items-start justify-between gap-4 mb-1">
                <div>
                  <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: 'var(--text-primary)' }}>
                    {label}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{desc}</p>
                </div>
                <span className="text-sm font-bold flex-shrink-0" style={{ color: 'var(--primary)', fontFamily: "'Space Grotesk',sans-serif" }}>
                  {ratings[key] ? `${ratings[key]}/5` : '—'}
                </span>
              </div>
              <StarRating
                value={ratings[key] || 0}
                onChange={(val) => setRatings((r) => ({ ...r, [key]: val }))}
              />
            </div>
          ))}
        </div>

        {/* Optional comment */}
        <div className="card p-6 mb-5">
          <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif" }}>
            Comment <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
          </label>
          <textarea
            className="input w-full resize-none"
            rows={3}
            maxLength={200}
            placeholder="One sentence about this session…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <p className="text-xs mt-1 text-right" style={{ color: 'var(--text-muted)' }}>
            {comment.length}/200
          </p>
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={submitting || !allRated}
          className="btn-primary w-full py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold"
          style={{ opacity: !allRated ? 0.5 : 1 }}
        >
          {submitting ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          {submitting ? 'Submitting…' : 'Submit Review'}
        </button>

        {!allRated && (
          <p className="text-xs text-center mt-2" style={{ color: 'var(--text-muted)' }}>
            Rate all {criteria.length} criteria to submit
          </p>
        )}
      </main>
    </div>
  );
}
