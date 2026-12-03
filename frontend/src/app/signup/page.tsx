'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { startGoogleSignIn, GoogleIcon } from '@/lib/googleAuth';
import { motion } from 'framer-motion';
import { ArrowRight, Loader2, User, Mail, Lock } from 'lucide-react';
import FloatingOrbs from '@/components/FloatingOrbs';
import MagneticButton from '@/components/MagneticButton';
import AnimatedBorder from '@/components/AnimatedBorder';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const { register, isLoading } = useAuthStore();
  const router = useRouter();

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await startGoogleSignIn();
      // Navigation to Google happens via full page redirect
    } catch {
      setError('Google sign-in is unavailable right now');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    const result = await register(email, password, name);
    if (result.success) {
      router.push('/onboarding');
    } else {
      setError(result.error || 'Registration failed');
    }
  };

  const formItems = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08, delayChildren: 0.15 },
    },
  };

  const formItem = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative">
      {/* Background effects */}
      <FloatingOrbs count={3} className="opacity-30" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[var(--bg-hover)] rounded-full blur-[100px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md relative z-10"
      >
        <AnimatedBorder className="rounded-sm" speed={1.5}>
          <div className="bg-[var(--bg-card)] rounded-sm px-8 py-10 md:px-10">
        <motion.div variants={formItem} initial="hidden" animate="show">
          <Link href="/" className="font-serif text-[22px] font-semibold tracking-tight inline-block mb-10">
            RO<span className="text-[var(--text-tertiary)]">LIO</span>
          </Link>
          <h1 className="font-serif text-[34px] font-semibold tracking-tight">Create your account</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-3">Start finding your perfect role</p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          className="space-y-5 mt-10"
          variants={formItems}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={formItem}>
            <label className="block text-[11px] text-[var(--text-muted)] mb-2 uppercase tracking-wider">Full Name</label>
            <div className="relative">
              <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Chen"
                autoComplete="name"
                className="!pl-10"
              />
            </div>
          </motion.div>
          <motion.div variants={formItem}>
            <label className="block text-[11px] text-[var(--text-muted)] mb-2 uppercase tracking-wider">Email</label>
            <div className="relative">
              <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="!pl-10"
              />
            </div>
          </motion.div>
          <motion.div variants={formItem}>
            <label className="block text-[11px] text-[var(--text-muted)] mb-2 uppercase tracking-wider">Password</label>
            <div className="relative">
              <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                autoComplete="new-password"
                className="!pl-10"
              />
            </div>
          </motion.div>

          {error && (
            <motion.p
              initial={{ opacity: 0, y: -5, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="text-sm text-[var(--text-secondary)] bg-[var(--bg-active)] border border-[var(--border-primary)] rounded-lg px-4 py-3"
            >
              {error}
            </motion.p>
          )}

          <motion.div variants={formItem}>
            <MagneticButton type="submit" disabled={isLoading || googleLoading} className="btn-premium btn-glow w-full bg-[var(--accent)] text-[var(--text-inverse)] py-3.5 rounded-full font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
              Create Account
              {!isLoading && <ArrowRight size={16} />}
            </MagneticButton>
          </motion.div>

          <motion.div variants={formItem} className="flex items-center gap-4 py-1">
            <span className="h-px flex-1 bg-[var(--bg-active)]" />
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">or</span>
            <span className="h-px flex-1 bg-[var(--bg-active)]" />
          </motion.div>

          <motion.div variants={formItem}>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading || googleLoading}
              className="w-full bg-[var(--bg-hover)] border border-[var(--border-secondary)] text-[var(--text-primary)] py-3.5 rounded-full font-medium text-sm flex items-center justify-center gap-2.5 hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)] hover:border-[var(--border-secondary)] transition-all disabled:opacity-50"
            >
              {googleLoading ? <Loader2 size={16} className="animate-spin" /> : <GoogleIcon size={16} />}
              Continue with Google
            </button>
            <p className="text-[11px] text-[var(--text-muted)] text-center mt-3">
              You can fill in your profile details later
            </p>
          </motion.div>
        </motion.form>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-center text-sm text-[var(--text-muted)] mt-10"
        >
          Already have an account?{' '}
          <Link href="/login" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors underline underline-offset-4 decoration-white/15 hover:decoration-white/40">
            Sign in
          </Link>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="mt-8 p-4 border border-[var(--border-primary)] rounded-sm bg-[var(--bg-hover)]"
        >
          <p className="text-[10px] text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">What you get</p>
          <div className="space-y-1.5">
            {['AI-powered job matching', 'Application tracking', 'Career intelligence'].map((item) => (
              <p key={item} className="text-xs text-[var(--text-tertiary)] flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-[var(--bg-active)]" />
                {item}
              </p>
            ))}
          </div>
        </motion.div>
          </div>
        </AnimatedBorder>
      </motion.div>
    </div>
  );
}
