'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Users, MessageCircle, TrendingUp, Sparkles, Rocket, ArrowRight, Check, Plus, X, Heart } from 'lucide-react';
import Reveal from '@/components/Reveal';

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
    color: 'var(--primary)',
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

// ── Per-community preview data ────────────────────────────────────
const COMMUNITY_PREVIEWS = {
  investor: {
    post: 'Just closed my 3rd deal this month 🎉 Happy to share what I look for in a pitch.',
    author: 'Vikram K.',
    initials: 'VK',
    avatarColor: '#D4A830',
    likes: 18,
    avatars: [
      { initials: 'VK', color: '#D4A830' },
      { initials: 'PR', color: '#6366F1' },
      { initials: 'SN', color: '#1D4ED8' },
      { initials: 'AT', color: '#7C3AED' },
    ],
  },
  startup: {
    post: 'Hit 500 users on our beta! 🚀 No paid ads — purely community-driven growth.',
    author: 'Aryan R.',
    initials: 'AR',
    avatarColor: '#1D4ED8',
    likes: 31,
    avatars: [
      { initials: 'AR', color: '#1D4ED8' },
      { initials: 'PM', color: '#059669' },
      { initials: 'DT', color: '#B45309' },
      { initials: 'KS', color: '#6366F1' },
    ],
  },
  newbie: {
    post: 'New here! Aspiring founder in EdTech — would love feedback from anyone who\'s been through it.',
    author: 'Sara M.',
    initials: 'SM',
    avatarColor: '#059669',
    likes: 9,
    avatars: [
      { initials: 'SM', color: '#059669' },
      { initials: 'RJ', color: '#D4A830' },
      { initials: 'NK', color: '#1D4ED8' },
      { initials: 'PL', color: '#7C3AED' },
    ],
  },
};

// ── Create Group Modal ────────────────────────────────────────────
function CreateGroupModal({ onClose, onCreated }) {
  const [name, setName]         = useState('');
  const [desc, setDesc]         = useState('');
  const [creating, setCreating] = useState(false);

  const submit = async () => {
    if (!name.trim()) { toast.error('Group name required'); return; }
    setCreating(true);
    try {
      const { data } = await api.post('/community/groups/create', { name: name.trim(), description: desc.trim(), invite_user_ids: [] });
      toast.success('Group created!');
      onCreated(data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create group');
    } finally { setCreating(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{backgroundColor:'rgba(0,0,0,0.6)'}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="w-full max-w-sm rounded-2xl p-5 shadow-modal" style={{backgroundColor:'var(--card)'}}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold" style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
            Create Private Group
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full"><X className="w-4 h-4"/></button>
        </div>
        <div className="space-y-3 mb-4">
          <input className="input w-full" placeholder="Group name *" maxLength={100}
            value={name} onChange={e=>setName(e.target.value)} />
          <textarea className="input w-full resize-none" rows={3} placeholder="Description (optional)"
            value={desc} onChange={e=>setDesc(e.target.value)} />
          <p className="text-xs" style={{color:'var(--text-muted)'}}>
            You can add members after creating the group.
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">Cancel</button>
          <button onClick={submit} disabled={!name.trim()||creating}
            className="btn-primary flex-1 py-2.5 rounded-lg">
            {creating?'Creating…':'Create Group'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CommunityLandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [memberships, setMemberships] = useState([]);
  const [joining, setJoining]         = useState(null);
  const [counts, setCounts]           = useState({});
  const [showCreateGroup, setShowCreateGroup] = useState(false);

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
      {showCreateGroup && (
        <CreateGroupModal
          onClose={()=>setShowCreateGroup(false)}
          onCreated={()=>{}}
        />
      )}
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
          {COMMUNITIES.map(({ slug, label, icon: Icon, color, bg, description, homeRole }, i) => {
            const member  = isMember(slug);
            const home    = isHome(slug);
            const preview = COMMUNITY_PREVIEWS[slug];

            return (
              <Reveal key={slug} direction="up" delay={i * 80}>
              <div className="card p-5">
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

                    {/* Member avatars + count */}
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex -space-x-2">
                        {preview.avatars.map((a, j) => (
                          <div key={j}
                            className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-[8px] font-bold text-white flex-shrink-0"
                            style={{ backgroundColor: a.color, borderColor: 'var(--card)', fontFamily: "'Space Grotesk',sans-serif" }}>
                            {a.initials}
                          </div>
                        ))}
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {counts[slug] ?? '—'} members
                      </p>
                    </div>

                    {/* Recent post preview */}
                    <div className="mb-3 px-3 py-2.5 rounded-xl"
                      style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center gap-1.5 mb-1">
                        <div className="w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-bold text-white flex-shrink-0"
                          style={{ backgroundColor: preview.avatarColor }}>
                          {preview.initials}
                        </div>
                        <span className="text-[10px] font-semibold" style={{ color: 'var(--text-secondary)', fontFamily: "'Space Grotesk',sans-serif" }}>
                          {preview.author}
                        </span>
                      </div>
                      <p className="text-[11px] leading-snug line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                        {preview.post}
                      </p>
                      <div className="flex items-center gap-1 mt-1.5">
                        <Heart className="w-2.5 h-2.5" style={{ color: 'var(--text-muted)' }} />
                        <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{preview.likes}</span>
                      </div>
                    </div>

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
              </Reveal>
            );
          })}
        </div>

        {/* Create Group section */}
        <div className="mt-6 card p-5">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{backgroundColor:'var(--primary-100)'}}>
              <MessageCircle className="w-5 h-5" style={{color:'var(--primary)'}}/>
            </div>
            <div>
              <h2 className="text-base font-bold" style={{fontFamily:"'Space Grotesk',sans-serif",color:'var(--text-primary)'}}>
                Private Groups
              </h2>
              <p className="text-xs" style={{color:'var(--text-secondary)'}}>
                Create a private group to chat with specific people across communities.
              </p>
            </div>
          </div>
          <button onClick={()=>setShowCreateGroup(true)}
            className="mt-3 btn-primary px-4 py-2 rounded-lg text-sm flex items-center gap-1.5 w-full justify-center">
            <Plus className="w-4 h-4"/> Create Group
          </button>
        </div>
      </main>
    </div>
  );
}
