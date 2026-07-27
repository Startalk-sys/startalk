'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Send, Image as ImageIcon, UserPlus, X, Users, Settings } from 'lucide-react';
import MediaLightbox from '@/components/MediaLightbox';
import { compressImage } from '@/lib/compressImage';

function timeAgo(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return new Date(d).toLocaleDateString();
}

function ChatBubble({ msg, isMe, onMediaClick }) {
  return (
    <div className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
      {!isMe && (
        <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-auto overflow-hidden"
          style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
          {msg.sender_photo
            ? <img src={msg.sender_photo} className="w-full h-full object-cover" alt={msg.sender_name} />
            : msg.sender_name?.[0]?.toUpperCase() || '?'}
        </div>
      )}
      <div className="max-w-[72%]">
        {!isMe && (
          <p className="text-[10px] mb-0.5 ml-1" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
            {msg.sender_name} · {timeAgo(msg.created_at)}
          </p>
        )}
        {msg.media_url && (
          <div className="mb-1 rounded-xl overflow-hidden max-w-[220px]">
            {msg.media_url.startsWith('data:video') || msg.media_url.includes('video')
              ? <video src={msg.media_url} controls className="w-full rounded-xl" style={{ maxHeight: '180px' }} />
              : <img src={msg.media_url} alt="media" className="w-full rounded-xl cursor-pointer"
                  style={{ maxHeight: '220px', objectFit: 'cover' }}
                  onClick={() => onMediaClick?.(msg.media_url)} />}
          </div>
        )}
        {msg.content && (
          <div className="px-3 py-2 rounded-2xl text-sm leading-relaxed"
            style={{
              backgroundColor: isMe ? 'var(--primary)' : 'var(--surface)',
              color: isMe ? '#fff' : 'var(--text-primary)',
              borderBottomRightRadius: isMe ? '4px' : undefined,
              borderBottomLeftRadius: !isMe ? '4px' : undefined,
            }}>
            {msg.content}
          </div>
        )}
        {isMe && (
          <p className="text-[10px] mt-0.5 text-right mr-1" style={{ color: 'var(--text-muted)' }}>
            {timeAgo(msg.created_at)}
          </p>
        )}
      </div>
    </div>
  );
}

function ChatInput({ onSend }) {
  const [text, setText] = useState('');
  const [media, setMedia] = useState(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef(null);

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error('File too large (max 20MB)'); return; }
    e.target.value = '';
    try {
      if (file.type.startsWith('image/')) {
        const compressed = await compressImage(file);
        setMedia(compressed);
      } else {
        const reader = new FileReader();
        reader.onload = () => setMedia(reader.result);
        reader.readAsDataURL(file);
      }
    } catch {
      toast.error('Failed to process file');
    }
  };

  const handleSend = async () => {
    if (!text.trim() && !media) return;
    setSending(true);
    try {
      await onSend(text.trim(), media);
      setText('');
      setMedia(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex-shrink-0 border-t px-4 py-3" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
      {media && (
        <div className="mb-2 relative inline-block">
          {media.startsWith('data:video')
            ? <video src={media} className="h-16 rounded-lg" />
            : <img src={media} alt="preview" className="h-16 rounded-lg object-cover" />}
          <button onClick={() => setMedia(null)}
            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
            style={{ backgroundColor: 'var(--primary)' }}>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <input type="file" ref={fileRef} className="hidden" accept="image/*,video/*" onChange={pickFile} />
        <button onClick={() => fileRef.current?.click()} className="btn-ghost p-2 rounded-full flex-shrink-0">
          <ImageIcon className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
        </button>
        <input
          className="input flex-1 rounded-full text-sm"
          placeholder="Message group…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          style={{ backgroundColor: 'var(--surface)' }}
        />
        <button
          onClick={handleSend}
          disabled={sending || (!text.trim() && !media)}
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
          style={{ backgroundColor: (text.trim() || media) ? 'var(--primary)' : 'var(--border)' }}
        >
          <Send className="w-4 h-4 text-white" />
        </button>
      </div>
    </div>
  );
}

export default function GroupChatPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();

  const [group, setGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [showMembers, setShowMembers] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  // Add member modal
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Group settings modal
  const [showSettings, setShowSettings] = useState(false);
  const [settingsName, setSettingsName] = useState('');
  const [settingsDesc, setSettingsDesc] = useState('');
  const [settingsPhoto, setSettingsPhoto] = useState(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const settingsPhotoRef = useRef(null);

  const bottomRef = useRef(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !id) return;
    Promise.all([
      api.get(`/community/groups/${id}`),
      api.get(`/community/groups/${id}/chat`),
    ]).then(([gR, mR]) => {
      setGroup(gR.data);
      setSettingsName(gR.data.name || '');
      setSettingsDesc(gR.data.description || '');
      setMessages(mR.data);
    }).catch((err) => {
      if (err.response?.status === 404 || err.response?.status === 403) {
        toast.error('Group not found or you are not a member');
        router.push('/messages');
      }
    }).finally(() => setPageLoading(false));
  }, [user, id]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('group:join_room', { group_id: id });
    const handler = ({ group_id, message }) => {
      if (group_id === id) setMessages((p) => [...p, message]);
    };
    socket.on('community:message', handler);
    return () => socket.off('community:message', handler);
  }, [socket, id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (content, media_url) => {
    await api.post(`/community/groups/${id}/chat`, { content, media_url });
  };

  // Search users for Add Member
  const searchUsers = async (q) => {
    setMemberSearch(q);
    if (!q.trim()) { setMemberResults([]); return; }
    setSearchLoading(true);
    try {
      const { data } = await api.get(`/community/search-users?q=${encodeURIComponent(q)}`);
      const existing = new Set((group?.members || []).map((m) => m.user_id));
      setMemberResults((data || []).filter((u) => !existing.has(u.id)));
    } catch {
      setMemberResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const addMember = async (userId) => {
    try {
      await api.post(`/community/groups/${id}/invite`, { user_id: userId });
      toast.success('Invite request sent!');
      setMemberResults((r) => r.filter((u) => u.id !== userId));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send invite');
    }
  };

  const leaveGroup = async () => {
    if (!confirm('Leave this group?')) return;
    try {
      await api.delete(`/community/groups/${id}/leave`);
      toast.success('Left group');
      router.push('/messages');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to leave');
    }
  };

  const deleteGroup = async () => {
    if (!confirm('Delete this group permanently? This cannot be undone.')) return;
    try {
      await api.delete(`/community/groups/${id}`);
      toast.success('Group deleted');
      router.push('/messages');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete');
    }
  };

  const pickSettingsPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Photo too large (max 5MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => setSettingsPhoto(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const saveSettings = async () => {
    if (!settingsName.trim()) { toast.error('Group name required'); return; }
    setSettingsSaving(true);
    try {
      const body = { name: settingsName.trim() };
      if (settingsDesc.trim()) body.description = settingsDesc.trim();
      if (settingsPhoto) body.photo_url = settingsPhoto;
      const { data } = await api.put(`/community/groups/${id}`, body);
      setGroup((g) => ({ ...g, ...data }));
      toast.success('Group updated');
      setShowSettings(false);
      setSettingsPhoto(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update group');
    } finally {
      setSettingsSaving(false);
    }
  };

  const isAdmin = group?.my_role === 'admin';
  const isCreator = group?.created_by === user?.id;

  if (loading || pageLoading || !user) return null;
  if (!group) return null;

  return (
    <div className="page-shell flex flex-col" style={{ minHeight: '100dvh' }}>
      <Navbar />

      {/* Header */}
      <div
        className="fixed top-[56px] md:top-[64px] left-0 right-0 z-40 flex items-center gap-2 px-3 py-3 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <button onClick={() => router.push('/messages')} className="btn-ghost p-2 rounded-full flex-shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="avatar w-8 h-8 flex items-center justify-center flex-shrink-0 overflow-hidden"
          style={{ backgroundColor: 'var(--primary-100)' }}>
          {group.photo_url
            ? <img src={group.photo_url} alt={group.name} className="w-full h-full object-cover" />
            : <Users className="w-4 h-4" style={{ color: 'var(--primary)' }} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
            {group.name}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {group.members?.length || 0} members
          </p>
        </div>
        <button
          onClick={() => { setShowAddMember(true); setShowMembers(false); }}
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: 'var(--primary-100)' }}
          title="Add member"
        >
          <UserPlus className="w-4 h-4" style={{ color: 'var(--primary)' }} />
        </button>
        <button onClick={() => setShowSettings(true)} className="btn-ghost p-2 rounded-full flex-shrink-0" title="Group settings">
          <Settings className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        </button>
        <button onClick={() => setShowMembers((v) => !v)} className="btn-ghost p-2 rounded-full flex-shrink-0" title="Members">
          <Users className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>

      {/* Members slide-in */}
      {showMembers && (
        <div
          className="fixed top-0 right-0 bottom-0 z-50 w-64 border-l shadow-modal overflow-y-auto"
          style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', paddingTop: '60px' }}
        >
          <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <p className="font-semibold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Members
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => { setShowAddMember(true); setShowMembers(false); }}
                className="btn-ghost p-1.5 rounded-full"
                title="Add member"
              >
                <UserPlus className="w-4 h-4" style={{ color: 'var(--primary)' }} />
              </button>
              <button onClick={() => setShowMembers(false)} className="btn-ghost p-1 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="p-3 space-y-2">
            {(group.members || []).map((m) => (
              <div key={m.user_id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
                <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
                  {m.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{m.name || 'Unknown'}</p>
                  {m.role === 'admin' && <p className="text-[10px]" style={{ color: 'var(--primary)' }}>Admin</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Member modal */}
      {showAddMember && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="w-full max-w-sm rounded-2xl shadow-modal p-5" style={{ backgroundColor: 'var(--card)' }}>
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                Add Member
              </p>
              <button onClick={() => { setShowAddMember(false); setMemberSearch(''); setMemberResults([]); }} className="btn-ghost p-1 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              className="input w-full rounded-xl text-sm mb-3"
              placeholder="Search by name…"
              value={memberSearch}
              onChange={(e) => searchUsers(e.target.value)}
              style={{ backgroundColor: 'var(--surface)' }}
              autoFocus
            />
            {searchLoading && <p className="text-xs text-center py-2" style={{ color: 'var(--text-muted)' }}>Searching…</p>}
            {!searchLoading && memberResults.length === 0 && memberSearch.trim() && (
              <p className="text-xs text-center py-2" style={{ color: 'var(--text-muted)' }}>No users found</p>
            )}
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {memberResults.map((u) => (
                <div key={u.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
                  <div className="avatar w-7 h-7 text-xs font-bold flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--primary-100)', color: 'var(--primary)' }}>
                    {u.name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{u.name}</p>
                    <p className="text-[10px] capitalize" style={{ color: 'var(--text-muted)' }}>{u.role}</p>
                  </div>
                  <button
                    onClick={() => addMember(u.id)}
                    className="px-2 py-1 rounded-lg text-xs font-semibold text-white flex-shrink-0"
                    style={{ backgroundColor: 'var(--primary)' }}
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Group settings modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="w-full max-w-sm rounded-2xl shadow-modal p-5" style={{ backgroundColor: 'var(--card)' }}>
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
                Group Settings
              </p>
              <button onClick={() => { setShowSettings(false); setSettingsPhoto(null); }} className="btn-ghost p-1 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            {isAdmin && (<>
              {/* Photo picker */}
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="avatar w-14 h-14 flex items-center justify-center flex-shrink-0 overflow-hidden cursor-pointer rounded-full border-2"
                  style={{ backgroundColor: 'var(--primary-100)', borderColor: 'var(--border)' }}
                  onClick={() => settingsPhotoRef.current?.click()}
                >
                  {settingsPhoto || group.photo_url
                    ? <img src={settingsPhoto || group.photo_url} alt="group" className="w-full h-full object-cover" />
                    : <Users className="w-7 h-7" style={{ color: 'var(--primary)' }} />}
                </div>
                <div>
                  <input type="file" ref={settingsPhotoRef} className="hidden" accept="image/*" onChange={pickSettingsPhoto} />
                  <button onClick={() => settingsPhotoRef.current?.click()} className="text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                    Change photo
                  </button>
                  {settingsPhoto && (
                    <button onClick={() => setSettingsPhoto(null)} className="block text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Remove</button>
                  )}
                </div>
              </div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>Group Name</label>
              <input
                className="input w-full rounded-xl text-sm mb-3"
                value={settingsName}
                onChange={(e) => setSettingsName(e.target.value)}
                style={{ backgroundColor: 'var(--surface)' }}
              />
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>Description</label>
              <textarea
                className="input w-full rounded-xl text-sm mb-4 resize-none"
                rows={3}
                value={settingsDesc}
                onChange={(e) => setSettingsDesc(e.target.value)}
                style={{ backgroundColor: 'var(--surface)' }}
              />
              <button
                onClick={saveSettings}
                disabled={settingsSaving || !settingsName.trim()}
                className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold"
              >
                {settingsSaving ? 'Saving…' : 'Save Changes'}
              </button>
            </>)}
            <div className="mt-4 pt-4 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
              {!isCreator && (
                <button onClick={leaveGroup}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}>
                  Leave Group
                </button>
              )}
              {isCreator && (
                <button onClick={deleteGroup}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-white"
                  style={{ backgroundColor: '#ef4444' }}>
                  Delete Group
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Media lightbox */}
      {lightboxIdx !== null && (() => {
        const allMedia = messages.filter(m=>m.media_url && !m.media_url.startsWith('data:video')).map(m=>m.media_url);
        return (
          <MediaLightbox
            media={allMedia}
            index={lightboxIdx}
            onClose={() => setLightboxIdx(null)}
            onPrev={() => setLightboxIdx(i => Math.max(0, i - 1))}
            onNext={() => setLightboxIdx(i => Math.min(allMedia.length - 1, i + 1))}
          />
        );
      })()}

      {/* Messages */}
      <main className="flex-1 overflow-y-auto px-4 space-y-3 pb-36 md:pb-24" style={{ paddingTop: '128px' }}>
        <div className="max-w-2xl mx-auto py-4 space-y-3">
          {messages.length === 0 && (
            <p className="text-center text-sm py-10" style={{ color: 'var(--text-muted)' }}>
              No messages yet — say hello!
            </p>
          )}
          {messages.map((m) => {
            const allMedia = messages.filter(x=>x.media_url && !x.media_url.startsWith('data:video')).map(x=>x.media_url);
            return (
              <ChatBubble key={m.id} msg={m} isMe={m.sender_id === user.id}
                onMediaClick={url => setLightboxIdx(allMedia.indexOf(url))} />
            );
          })}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Input — fixed above mobile navbar */}
      <div className="fixed bottom-[82px] md:bottom-0 md:left-[245px] left-0 right-0">
        <ChatInput onSend={handleSend} />
      </div>
    </div>
  );
}
