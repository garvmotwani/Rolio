'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function KeyboardShortcuts() {
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const router = useRouter();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K → open search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(prev => !prev);
      }
      // Escape → close search
      if (e.key === 'Escape') {
        setShowSearch(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/jobs?q=${encodeURIComponent(query.trim())}`);
      setShowSearch(false);
      setQuery('');
    }
  };

  return (
    <AnimatePresence>
      {showSearch && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSearch(false)}
            className="fixed inset-0 bg-[rgba(10,8,6,0.60)] backdrop-blur-sm z-[9990]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ type: 'spring', damping: 30, stiffness: 400 }}
            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-lg z-[9999] px-4"
          >
            <form onSubmit={handleSubmit} className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-sm shadow-2xl overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4">
                <Search size={18} className="text-[var(--text-tertiary)] shrink-0" />
                <input
                  autoFocus
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search jobs, skills, companies..."
                  className="flex-1 bg-transparent text-[var(--text-primary)] text-sm outline-none placeholder:text-[var(--text-muted)]"
                />
                <kbd className="hidden sm:inline text-[10px] text-[var(--text-muted)] bg-[var(--bg-hover)] border border-[var(--border-secondary)] px-1.5 py-0.5 rounded">
                  ESC
                </kbd>
              </div>
              <div className="border-t border-[var(--border-primary)] px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-4 text-[10px] text-[var(--text-muted)]">
                  <span><kbd className="bg-[var(--bg-hover)] border border-[var(--border-secondary)] px-1 rounded">↵</kbd> to search</span>
                  <span><kbd className="bg-[var(--bg-hover)] border border-[var(--border-secondary)] px-1 rounded">ESC</kbd> to close</span>
                </div>
                <button type="submit" className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors">
                  Search →
                </button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
