'use client';

import { motion } from 'framer-motion';

interface PremiumLoaderProps {
  text?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function PremiumLoader({ text = 'Loading...', size = 'md', className = '' }: PremiumLoaderProps) {
  const sizeMap = { sm: 80, md: 120, lg: 180 };
  const s = sizeMap[size];

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className="relative" style={{ width: s, height: s }}>
        {/* Outer ring */}
        <motion.div
          className="absolute inset-0 rounded-full border border-[var(--border-secondary)]"
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />
        {/* Middle ring */}
        <motion.div
          className="absolute inset-[15%] rounded-full border border-[var(--border-secondary)]"
          animate={{ rotate: -360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
        {/* Inner pulsing orb */}
        <motion.div
          className="absolute inset-[35%] rounded-full bg-[var(--bg-active)]"
          animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Glow */}
        <motion.div
          className="absolute inset-[25%] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(222,201,167,0.08) 0%, transparent 70%)' }}
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      {text && (
        <motion.p
          className="text-xs text-[var(--text-muted)] mt-4 tracking-wide"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}
