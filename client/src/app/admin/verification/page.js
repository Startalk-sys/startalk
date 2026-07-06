'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import VerifiedBadge from '@/components/VerifiedBadge';
import { ShieldCheck, ShieldX, Clock, Users, CheckCircle, XCircle } from 'lucide-react';

const statusConfig = {
  pending_verification: { label: 'Pending',  cls: 'badge-warning' },
  verified:             { label: 'Verified', cls: 'badge-success' },
  rejected:             { label: 'Rejected', cls: 'badge-error' },
};

const tabs = ['pending_verification', 'verified', 'rejected'];
const tabLabels = { pending_verification: 'Pending', verified: 'Verified', rejected: 'Rejected' };

export default function AdminVerificationPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [investors, setInvestors] = useState([]);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('pending_verification');
  const [fetching, setFetching] = useState(true);
  const [notes, setNotes] = useState({});
  const [acting, setActing] = useState(null);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) router.push('/');
  }, [user, loading, router]);

  const fetchData = async () => {
    try {
      const [queueRes, statsRes] = await Promise.all([
        api.get('/admin/verification-queue'),
        api.get('/admin/stats'),
      ]);
      setInvestors(queueRes.data);
      setStats(statsRes.data);
    } catch {
      toast.error('Failed to load verification queue');
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') fetchData();
  }, [user]);

  const approve = async (id) => {
    setActing(id);
    try {
      await api.patch(`/admin/investors/${id}/approve`, { notes: notes[id] || '' });
      toast.success('Investor verified!');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve');
    } finally {
      setActing(null);
    }
  };

  const reject = async (id) => {
    if (!notes[id]?.trim()) {
      toast.error('Please add a rejection reason in the notes field');
      return;
    }
    setActing(id);
    try {
      await api.patch(`/admin/investors/${id}/reject`, { notes: notes[id] });
      toast.success('Investor rejected.');
      fetchData();
    } catch {
      toast.error('Failed to reject');
    } finally {
      setActing(null);
    }
  };

  const filtered = investors.filter((i) => i.verification_status === tab);

  if (loading || !user) return null;
  if (user.role !== 'admin') return null;

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: 'var(--bg)' }}>
      {/* Header */}
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <ShieldCheck className="w-6 h-6" style={{ color: 'var(--primary)' }} />
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
          >
            Investor Verification Queue
          </h1>
        </div>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          Admin only · Verify after 24-hour hold. Approval button is disabled until the hold expires.
        </p>

        {/* Stats row */}
        {stats && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: 'Pending Review', value: stats.pending,  icon: Clock,       color: '#F59E0B' },
              { label: 'Verified',       value: stats.verified, icon: CheckCircle, color: '#22C55E' },
              { label: 'Rejected',       value: stats.rejected, icon: XCircle,     color: '#EF4444' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="card flex items-center gap-4 py-4">
                <Icon className="w-8 h-8 flex-shrink-0" style={{ color }} />
                <div>
                  <p
                    className="text-2xl font-bold"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
                  >
                    {value}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div
          className="flex gap-1 p-1 rounded-xl mb-6 w-fit"
          style={{ backgroundColor: 'var(--surface)' }}
        >
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                backgroundColor: tab === t ? 'var(--primary)' : 'transparent',
                color: tab === t ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              {tabLabels[t]}
            </button>
          ))}
        </div>

        {/* Queue */}
        {fetching ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-36 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No {tabLabels[tab].toLowerCase()} investors.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((inv) => {
              const hoursLeft = Math.max(0, 24 - (inv.hours_since_submission || 0));
              const holdMet = inv.eligible_for_approval;
              const cfg = statusConfig[inv.verification_status];

              return (
                <div key={inv.id} className="card">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">

                    {/* Info */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className="font-bold text-base"
                          style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
                        >
                          {inv.name || '—'}
                        </h3>
                        <span className={`badge ${cfg.cls}`}>{cfg.label}</span>
                        {inv.verification_status === 'verified' && (
                          <VerifiedBadge size="sm" showLabel />
                        )}
                      </div>

                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {inv.email} · {inv.firm || 'Independent'}
                      </p>

                      {inv.linkedin_url && (
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          LinkedIn: {inv.linkedin_url}
                        </p>
                      )}

                      {inv.investment_background && (
                        <div
                          className="mt-2 p-3 rounded-lg text-sm"
                          style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}
                        >
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Background claim:{' '}
                          </span>
                          {inv.investment_background}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-3 mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span>
                          Submitted:{' '}
                          {inv.submitted_at
                            ? new Date(inv.submitted_at).toLocaleString()
                            : '—'}
                        </span>
                        {inv.verified_at && (
                          <span>Verified: {new Date(inv.verified_at).toLocaleString()}</span>
                        )}
                        {inv.verification_status === 'pending_verification' && (
                          <span
                            className="font-semibold"
                            style={{ color: holdMet ? '#22C55E' : '#F59E0B' }}
                          >
                            {holdMet
                              ? '24h hold complete — eligible for approval'
                              : `24h hold: ${hoursLeft.toFixed(1)}h remaining`}
                          </span>
                        )}
                      </div>

                      {inv.admin_notes && (
                        <p className="text-xs italic mt-1" style={{ color: 'var(--text-muted)' }}>
                          Note: {inv.admin_notes}
                        </p>
                      )}
                    </div>

                    {/* Actions (pending only) */}
                    {inv.verification_status === 'pending_verification' && (
                      <div className="flex flex-col gap-2 min-w-[200px]">
                        <input
                          className="input text-xs"
                          placeholder="Admin notes (required for rejection)"
                          value={notes[inv.id] || ''}
                          onChange={(e) => setNotes({ ...notes, [inv.id]: e.target.value })}
                        />
                        <button
                          onClick={() => approve(inv.id)}
                          disabled={!holdMet || acting === inv.id}
                          className="btn-primary text-xs py-2 rounded-md flex items-center justify-center gap-1.5 disabled:cursor-not-allowed"
                          title={!holdMet ? `24h hold: ${hoursLeft.toFixed(1)}h remaining` : 'Approve'}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {acting === inv.id ? 'Approving…' : holdMet ? 'Approve' : `Wait ${hoursLeft.toFixed(1)}h`}
                        </button>
                        <button
                          onClick={() => reject(inv.id)}
                          disabled={acting === inv.id}
                          className="btn-secondary text-xs py-2 rounded-md flex items-center justify-center gap-1.5"
                          style={{ color: '#EF4444', borderColor: '#EF4444' }}
                        >
                          <ShieldX className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
