import { ShieldCheck } from 'lucide-react';

/**
 * size: 'sm' | 'md' | 'lg'
 * showLabel: show "Verified Investor" text alongside icon
 */
export default function VerifiedBadge({ size = 'md', showLabel = false }) {
  const sizeMap = {
    sm: { icon: 'w-3 h-3', text: 'text-[10px]', px: 'px-1.5 py-0.5', gap: 'gap-1' },
    md: { icon: 'w-3.5 h-3.5', text: 'text-xs',    px: 'px-2 py-0.5',   gap: 'gap-1.5' },
    lg: { icon: 'w-4 h-4',     text: 'text-sm',    px: 'px-2.5 py-1',   gap: 'gap-1.5' },
  };
  const s = sizeMap[size];

  if (!showLabel) {
    return (
      <span title="Verified Investor">
        <ShieldCheck
          className={`${s.icon} flex-shrink-0`}
          style={{ color: 'var(--primary)' }}
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center ${s.gap} ${s.px} rounded-full font-semibold flex-shrink-0`}
      style={{
        backgroundColor: 'var(--primary-100)',
        color: 'var(--primary)',
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      <ShieldCheck className={s.icon} />
      {showLabel && <span className={s.text}>Verified Investor</span>}
    </span>
  );
}
