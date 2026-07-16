'use client';
import { Building2, Briefcase, DollarSign, MessageCircle, Check, X } from 'lucide-react';
import VerifiedBadge from '@/components/VerifiedBadge';

const statusConfig = {
  pending:  { label: 'Pending',  cls: 'badge-warning' },
  accepted: { label: 'Accepted', cls: 'badge-success' },
  rejected: { label: 'Declined', cls: 'badge-error' },
};

export default function MatchCard({ match, onAccept, onReject, onMessage, role }) {
  const status = statusConfig[match.status] || statusConfig.pending;
  const name  = role === 'startup' ? match.investor_name : match.startup_name;
  const sub   = role === 'startup' ? match.firm         : match.industry;
  const photo = match.photo_url || null;

  return (
    <div className="card card-hover flex flex-col gap-4">

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="avatar w-11 h-11 text-sm font-bold flex items-center justify-center flex-shrink-0 overflow-hidden"
            style={{
              backgroundColor: 'var(--primary-100)',
              color: 'var(--primary)',
              fontFamily: "'Space Grotesk', sans-serif",
            }}
          >
            {photo
              ? <img src={photo} alt={name} className="w-full h-full object-cover" />
              : name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3
                className="font-bold text-sm truncate"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}
              >
                {name}
              </h3>
              {match.verification_status === 'verified' && <VerifiedBadge size="sm" />}
            </div>
            <p className="text-xs truncate flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <Building2 className="w-3 h-3 flex-shrink-0" />
              {sub || '—'}
            </p>
          </div>
        </div>
        <span className={`badge ${status.cls} flex-shrink-0`}>{status.label}</span>
      </div>

      {/* Meta */}
      {role === 'investor' && (
        <div className="flex flex-wrap gap-2">
          {match.stage && (
            <span className="badge badge-secondary flex items-center gap-1">
              <Briefcase className="w-3 h-3" /> {match.stage}
            </span>
          )}
          {match.industry && (
            <span className="badge" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}>
              {match.industry}
            </span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-auto pt-1">
        {role === 'startup' && match.status === 'pending' && (
          <>
            <button
              onClick={() => onAccept(match.id)}
              className="btn-primary text-xs py-2 flex-1 rounded-md flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> Accept
            </button>
            <button
              onClick={() => onReject(match.id)}
              className="btn-secondary text-xs py-2 flex-1 rounded-md flex items-center justify-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" /> Decline
            </button>
          </>
        )}
        {match.status === 'accepted' && (
          <button
            onClick={() => onMessage(match.id)}
            className="btn-primary text-xs py-2 flex-1 rounded-md flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Open Chat
          </button>
        )}
        {match.status === 'rejected' && (
          <p
            className="text-xs text-center w-full py-1"
            style={{ color: 'var(--text-muted)' }}
          >
            This match was declined.
          </p>
        )}
      </div>
    </div>
  );
}
