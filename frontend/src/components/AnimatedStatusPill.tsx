'use client';

import { motion } from 'framer-motion';

/* Night Press status ramp: neutral steps for progress, cream for momentum,
   a filled cream pill for the offer, ember for the rejection. */
const statusStyles: Record<string, { bg: string; text: string; dot: string; glow?: string }> = {
  applied: { bg: 'bg-[var(--bg-hover)]', text: 'text-[var(--text-secondary)]', dot: 'bg-[var(--text-tertiary)]' },
  screening: { bg: 'bg-[var(--bg-hover)]', text: 'text-[var(--accent)]', dot: 'bg-[var(--accent)]', glow: 'shadow-[0_0_8px_rgba(222,201,167,0.14)]' },
  interview: { bg: 'bg-[var(--bg-hover)]', text: 'text-[var(--accent)]', dot: 'bg-[var(--accent)]', glow: 'shadow-[0_0_8px_rgba(222,201,167,0.2)]' },
  offer: { bg: 'bg-[var(--accent)]', text: 'text-[var(--text-inverse)]', dot: 'bg-[var(--text-inverse)]', glow: 'shadow-[0_0_10px_rgba(222,201,167,0.28)]' },
  rejected: { bg: 'bg-[var(--bg-hover)]', text: 'text-[var(--ember)]', dot: 'bg-[var(--ember)]' },
  withdrawn: { bg: 'bg-[var(--bg-hover)]', text: 'text-[var(--text-muted)]', dot: 'bg-[var(--text-muted)]' },
};

interface AnimatedStatusPillProps {
  status: string;
  className?: string;
}

export default function AnimatedStatusPill({ status, className = '' }: AnimatedStatusPillProps) {
  const style = statusStyles[status] || statusStyles.applied;

  return (
    <motion.span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium capitalize ${style.bg} ${style.text} ${style.glow || ''} ${className}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <span className="relative flex h-1.5 w-1.5">
        {status === 'interview' || status === 'screening' ? (
          <span className={`absolute inline-flex h-full w-full rounded-full ${style.dot} opacity-75 animate-ping`} />
        ) : null}
        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${style.dot}`} />
      </span>
      {status}
    </motion.span>
  );
}
