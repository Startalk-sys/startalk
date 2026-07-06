'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Users, MessageCircle, TrendingUp, Sparkles, Rocket, Lock, ArrowRight, Check } from 'lucide-react';

const COMMUNITIES = [
  {
    slug: 'investor',
    label: 'Investor Community',
    icon: TrendingUp,
    color: '#6366f1',
    bg: '#eef2ff',
    description: 'Connect with fellow investors. Share deal flow, co-invest, discuss market trends.',
    homeRole: 'investor',
  },
  {
    slug: 'startup',
    label: 'Startup Community',
    icon: Rocket,
    color: '#E8400C',
    bg: '#fff5f0',
    description: 'Founders helping founders. Share progress, get feedback, find talent, raise funds.',
    homeRole: 'startup',
  },
  {
    slug: 'newbie',
    label: 'Newbie Community',
    icon: Sparkles,
    color: '#059669',
    bg: '#ecfdf5',
    description: 'New to startups? Share your skills, rate startup ideas, find your first role.',
    homeRole: 'newbie',
  },
];

export default function CommunityLandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [memberships, setMemberships] = useState([]);
  const [joining, setJoining]         = useState(null);
  const [counts, setCounts]           = useState({});

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    api.get('/community/my-communities').then(r => setMemberships(r.data)).catch(() => {});
    // get member counts
    Promise.all(COMMUNITIES.map(c =>
      api.get(`/community/${c.slug}`).then(r => ({ slug: c.slug, count: r.data.member_count })).catch(() => ({ slug: c.slug, count: 0 }))
    )).then(results => {
      const map = {};
      results.forEach(r => { map[r.slug] = r.count; });
      setCounts(map);
    });
  }, [user]);

  const isMember = (slug) => memberships.some(m => m.community === slug);
  const isHome   = (slug) => memberships.some(m => m.community === slug && m.is_home);

  const handleJoin = async (slug) => {
    setJoining(slug);
    try {
      await api.post('/community/join', { community: slug });
      setMemberships(prev => [...prev.filter(m => m.community !== slug),
        { community: slug, is_home: isHome(slug) }]);
      toast.success('Joined! Welcome to the community.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to join');
    } finally {
      setJoining(null);
    }
  };

  if (loading || !user) return null;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-1"
            style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
            Communities
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Join communities, chat live, share posts, and connect with people across the ecosystem.
          </p>
        </div>

        <div className="space-y-4">
          {COMMUNITIES.map(({ slug, label, icon: Icon, color, bg, description, homeRole }) => {
            const member  = isMember(slug);
            const home    = isHome(slug);
            const locked  = homeRole !== user.role && !member;
            // investors/founders/newbies can join any community

            return (
              <div key={slug} className="card p-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: bg }}>
                    <Icon className="w-6 h-6" style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <h2 className="text-base font-bold"
                        style={{ fontFamily:"'Space Grotesk',sans-serif", color:'var(--text-primary)' }}>
                        {label}
                      </h2>
                      {home && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                          style={{ backgroundColor: bg, color }}>
                          Your home
                        </span>
                      )}
                      {member && !home && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                          style={{ backgroundColor:'var(--surface)', color:'var(--text-muted)' }}>
                          Joined
                        </span>
                      )}
                    </div>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-secondary)' }}>{description}</p>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                      <Users className="w-3 h-3 inline mr-1" />
                      {counts[slug] ?? '—'} members
                    </p>
                    <div className="flex gap-2">
                      {member ? (
                        <button onClick={() => router.push(`/community/${slug}`)}
                          className="btn-primary px-4 py-2 rounded-lg text-sm flex items-center gap-1.5"
                          style={{ backgroundColor: color, border: 'none' }}>
                          <MessageCircle className="w-3.5 h-3.5" /> Open <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button onClick={() => handleJoin(slug)} disabled={joining === slug}
                          className="btn-primary px-4 py-2 rounded-lg text-sm flex items-center gap-1.5"
                          style={{ backgroundColor: color, border: 'none', opacity: joining === slug ? 0.7 : 1 }}>
                          {joining === slug
                            ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            : <Check className="w-3.5 h-3.5" />}
                          Join Community
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
