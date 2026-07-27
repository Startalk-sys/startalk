'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import {
  ArrowLeft, User, Star, Globe, Linkedin,
  TrendingUp, Lightbulb, CheckCircle,
} from 'lucide-react';
import VerifiedBadge from '@/components/VerifiedBadge';

function Stars({ value }) {
  if (!value) return <span className="text-xs" style={{ color: 'var(--text-muted)' }}>No rating</span>;
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(n => (
        <Star key={n} className="w-3.5 h-3.5" fill={n <= Math.round(value) ? '#F59E0B' : 'none'} stroke="#F59E0B" />
      ))}
      <span className="text-xs ml-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>{value}</span>
    </span>
  );
}

function Avatar({ url, name, size = 20 }) {
  return (
    <div className={`avatar w-${size} h-${size} flex items-center justify-center flex-shrink-0 overflow-hidden rounded-full`}
      style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: size * 2.2 + 'px' }}>
      {url ? <img src={url} alt={name} className="w-full h-full object-cover" /> : name?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

export default function PublicProfilePage() {
  const { userId } = useParams();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !userId) return;
    api.get(`/users/${userId}/profile`)
      .then(r => setProfile(r.data))
      .catch(() => router.push('/dashboard'))
      .finally(() => setFetching(false));
  }, [user, userId]);

  if (loading || !user) return null;

  const name = profile?.name || profile?.startup_name || 'User';
  const photo = profile?.photo_url;
  const avgRating = profile?.avg_rating;
  const reviews = profile?.reviews || [];

  const industries = Array.isArray(profile?.focus_areas)
    ? profile.focus_areas
    : (profile?.focus_areas || '').split(',').map(s => s.trim()).filter(Boolean);

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm mb-5 btn-ghost px-2 py-1 rounded-lg" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        {fetching ? (
          <div className="space-y-4">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-12 rounded-lg" />)}</div>
        ) : !profile ? (
          <div className="text-center py-12"><User className="w-12 h-12 mx-auto opacity-20 mb-3" /><p style={{ color: 'var(--text-muted)' }}>Profile not found</p></div>
        ) : (
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk',sans-serif", fontSize: '32px', fontWeight: 700 }}>
                {photo ? <img src={photo} alt={name} className="w-full h-full object-cover" /> : name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>{name}</h1>
                  {profile.verification_status === 'verified' && <VerifiedBadge size="md" showLabel />}
                </div>
                <p className="text-sm capitalize" style={{ color: 'var(--text-secondary)' }}>{profile.role}</p>
                {avgRating && (
                  <div className="mt-1"><Stars value={avgRating} /></div>
                )}
              </div>
            </div>

            {/* Role-specific details */}
            {profile.role === 'startup' && (
              <div className="card space-y-3">
                {profile.tagline && <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{profile.tagline}</p>}
                <div className="flex flex-wrap gap-2">
                  {profile.industry && <span className="badge badge-info">{profile.industry}</span>}
                  {profile.phase && <span className="badge" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}>{profile.phase}</span>}
                </div>
                {profile.startup_bio && <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{profile.startup_bio}</p>}
                {profile.website && (
                  <a href={profile.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                    <Globe className="w-3.5 h-3.5" /> {profile.website.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>
            )}

            {profile.role === 'investor' && (
              <div className="card space-y-3">
                {profile.firm && <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{profile.firm}</p>}
                {profile.investor_bio && <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{profile.investor_bio}</p>}
                {industries.length > 0 && (
                  <div className="flex flex-wrap gap-2">{industries.map(ind => <span key={ind} className="badge badge-info">{ind}</span>)}</div>
                )}
                {(profile.min_investment || profile.max_investment) && (
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Ticket size: ${Number(profile.min_investment || 0).toLocaleString()} – ${Number(profile.max_investment || 0).toLocaleString()}
                  </p>
                )}
                {profile.linkedin && (
                  <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                    <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                  </a>
                )}
              </div>
            )}

            {profile.role === 'newbie' && (
              <div className="card space-y-3">
                {profile.aspiration && (
                  <div className="flex items-center gap-2">
                    {profile.aspiration === 'investor' ? <TrendingUp className="w-4 h-4" style={{ color: 'var(--primary)' }} /> : <Lightbulb className="w-4 h-4" style={{ color: 'var(--primary)' }} />}
                    <span className="text-sm font-semibold" style={{ color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                      {profile.aspiration === 'investor' ? 'Aspiring Investor' : 'Aspiring Founder'}
                    </span>
                  </div>
                )}
                {profile.newbie_bio && <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{profile.newbie_bio}</p>}
              </div>
            )}

            {/* Reviews */}
            {reviews.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                  Reviews ({reviews.length}) · avg {avgRating}
                </p>
                {reviews.map((r, i) => (
                  <div key={i} className="card space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)', fontFamily: "'Space Grotesk',sans-serif", fontSize: '11px', fontWeight: 700 }}>
                        {r.reviewer_photo
                          ? <img src={r.reviewer_photo} alt={r.reviewer_name} className="w-full h-full object-cover" />
                          : r.reviewer_name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{r.reviewer_name || 'Anonymous'}</span>
                      <span className="ml-auto"><Stars value={r.rating} /></span>
                    </div>
                    {r.comment && <p className="text-sm italic" style={{ color: 'var(--text-secondary)' }}>"{r.comment}"</p>}
                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
