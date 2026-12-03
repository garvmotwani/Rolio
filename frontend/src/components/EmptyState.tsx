'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export default function EmptyState({ icon, title, description, actionLabel, actionHref, onAction }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: 'spring', damping: 20 }}
        className="w-16 h-16 rounded-sm bg-[var(--bg-hover)] border border-[var(--border-primary)] flex items-center justify-center mb-5"
      >
        <div className="text-[var(--text-muted)]">{icon}</div>
      </motion.div>

      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="font-serif text-[17px] font-semibold text-[var(--text-secondary)] mb-2"
      >
        {title}
      </motion.h3>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-sm text-[var(--text-tertiary)] max-w-sm mb-6"
      >
        {description}
      </motion.p>

      {(actionLabel && actionHref) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Link
            href={actionHref}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--text-inverse)] text-sm font-medium hover:bg-[var(--text-primary)] transition-all shadow-lg shadow-white/10"
          >
            {actionLabel}
            <ArrowRight size={14} />
          </Link>
        </motion.div>
      )}

      {onAction && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <button
            onClick={onAction}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--text-inverse)] text-sm font-medium hover:bg-[var(--text-primary)] transition-all shadow-lg shadow-white/10"
          >
            {actionLabel}
            <ArrowRight size={14} />
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
