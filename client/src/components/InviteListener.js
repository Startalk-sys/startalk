'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import SessionInviteModal from './SessionInviteModal';
import toast from 'react-hot-toast';

export default function InviteListener() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();
  const [pendingInvite, setPendingInvite] = useState(null);

  useEffect(() => {
    if (!socket || !user) return;

    // ── Founder: incoming pitch invite ───────────────────────────
    const handleInvite = (data) => {
      if (user.role !== 'startup') return;
      setPendingInvite({
        ...data.notification,
        investor_name: data.investor_name,
        expires_at: data.expires_at,
        data: {
          ...data.notification?.data,
          invite_id: data.invite?.id,
        },
      });
    };

    const handleExpired = ({ invite_id }) => {
      setPendingInvite((prev) => {
        if (prev?.data?.invite_id === invite_id) return null;
        return prev;
      });
    };

    // ── Both parties: review required after pitch ─────────────────
    const handleReviewRequired = ({ invite_id }) => {
      toast('Please rate your session before continuing.', {
        icon: '⭐',
        duration: 5000,
      });
      router.push(`/review/${invite_id}`);
    };

    socket.on('session:invite',         handleInvite);
    socket.on('session:invite_expired', handleExpired);
    socket.on('review:required',        handleReviewRequired);

    return () => {
      socket.off('session:invite',         handleInvite);
      socket.off('session:invite_expired', handleExpired);
      socket.off('review:required',        handleReviewRequired);
    };
  }, [socket, user, router]);

  if (!pendingInvite) return null;

  return (
    <SessionInviteModal
      invite={pendingInvite}
      onClose={() => setPendingInvite(null)}
    />
  );
}
