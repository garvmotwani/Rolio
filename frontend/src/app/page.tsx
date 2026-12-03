'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, useInView, useScroll, useTransform, useSpring } from 'framer-motion';
import { ArrowRight, Zap, Target, BarChart3, FileCheck, Search, Users, Briefcase, ChevronRight, Sparkles, Brain, LineChart, Rocket } from 'lucide-react';
import dynamic from 'next/dynamic';
import TiltCard from '@/components/TiltCard';
import MagneticButton from '@/components/MagneticButton';
import TextScramble from '@/components/TextScramble';
import GradientBorder from '@/components/GradientBorder';
import AnimatedBorder from '@/components/AnimatedBorder';
import ParticleField from '@/components/ParticleField';
import ParallaxSection from '@/components/ParallaxSection';

// Lazy-load heavy visual components to reduce initial bundle
const ParticleHero = dynamic(() => import('@/components/three/ParticleHero'), { ssr: false, loading: () => <div className="absolute inset-0 bg-[var(--bg-card)]" /> });
const FloatingOrbs = dynamic(() => import('@/components/FloatingOrbs'), { ssr: false });
const GradientMesh = dynamic(() => import('@/components/GradientMesh'), { ssr: false });

/* ─── Scroll-triggered Section ─── */
function FadeInSection({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── Animated Counter ─── */
function AnimatedStat({ value, label, delay = 0 }: { value: string; label: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      className="text-center"
    >
      <p className="text-3xl md:font-serif text-[34px] font-semibold tracking-tight">{value}</p>
      <p className="text-xs text-[var(--text-muted)] mt-2 tracking-wider uppercase">{label}</p>
    </motion.div>
  );
}

/* ─── Data ─── */
const steps = [
  { num: '01', title: 'Build your profile', desc: 'Import your resume or enter your skills, experience, education, and career preferences.', icon: Users },
  { num: '02', title: 'Rolio understands you', desc: 'Our engine analyzes your skills, experience level, and preferences to build your career profile.', icon: Brain },
  { num: '03', title: 'Discover matched opportunities', desc: 'Get ranked job recommendations with explainable match scores showing exactly why each job fits.', icon: Target },
  { num: '04', title: 'Apply and track', desc: 'Save jobs, apply directly, and manage your entire application pipeline from one dashboard.', icon: FileCheck },
];

const features = [
  { icon: BarChart3, title: 'Explainable Match Scores', desc: "Every recommendation shows exactly which skills, experience, and preferences match — and which don't.", gradient: 'from-white/5 to-transparent' },
  { icon: Search, title: 'Intelligent Search', desc: 'Search by title, skill, company, or location. Filter by work type, experience level, and salary.', gradient: 'from-white/5 to-transparent' },
  { icon: Briefcase, title: 'Application Tracker', desc: 'Track every application from saved to applied to interview to offer. Never lose track again.', gradient: 'from-white/5 to-transparent' },
  { icon: Zap, title: 'AI Career Assistant', desc: 'Ask about resume improvements, skill gaps, interview prep, and career strategy.', gradient: 'from-white/5 to-transparent' },
  { icon: Brain, title: 'Resume Intelligence', desc: 'Upload your resume and Rolio extracts skills, experience, and education to power your matches.', gradient: 'from-white/5 to-transparent' },
  { icon: Rocket, title: 'Career Roadmap', desc: 'Get personalized career advice and skill gap analysis to level up your profile.', gradient: 'from-white/5 to-transparent' },
];

const testimonials = [
  { quote: 'I stopped keeping a spreadsheet. Rolio keeps it for me — and told me which of the forty tabs I had open was actually worth applying to.', name: 'Meera R.', role: 'Product intern · Bengaluru' },
  { quote: 'The fit score named the gaps before the rejections did. I closed two of them and started hearing back the same month.', name: 'Aditya S.', role: 'Backend engineer · Hyderabad' },
  { quote: 'Cover letters stopped sounding like press releases. One page, the role\u2019s own words, out the door in a minute.', name: 'Nidhi K.', role: 'Data analyst · Pune' },
];

const faqs = [
  { q: 'Where do the jobs come from?', a: 'Google for Jobs and the Rolio database, refreshed continuously. Free boards such as Remotive and Jobicy are included and labelled with their source, so nothing arrives unattributed.' },
  { q: 'How is the fit score calculated?', a: 'Skills, experience, location and salary preferences are scored against each posting. The skills that matched and the ones that are missing appear on every card, so the number is never a mystery.' },
  { q: 'Do I need to upload a resume?', a: 'You can start without one. Importing it fills in your skills, experience and education, and raises match quality immediately — it is the difference between browsing and being ranked.' },
  { q: 'Is my inbox read?', a: 'Only if you switch Gmail auto-sync on. Only messages from hiring domains, only to move applications between stages, and only while the setting stays on.' },
  { q: 'What does it cost?', a: 'Searching, matching and tracking are free. No card, no trial wall, no \u201cpremium match\u201d tier holding back the scores you already earned.' },
];

/* ─── Bento Feature Card ─── */
function BentoCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  const Icon = feature.icon;
  return (
    <TiltCard className="rounded-sm" tiltAmount={4}>
      <div className="p-6 md:p-8 bg-[var(--bg-card)] border border-[var(--border-primary)] hover:border-[var(--border-secondary)] rounded-sm transition-all duration-500 group relative overflow-hidden h-full hover-lift">
        {/* Glow effect on hover */}
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-[var(--bg-hover)] rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-[var(--bg-hover)] rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        <div className="relative z-10">
          <div className="w-11 h-11 rounded-sm bg-[var(--bg-hover)] border border-[var(--border-secondary)] flex items-center justify-center mb-5 group-hover:bg-[var(--bg-active)] group-hover:border-[var(--border-secondary)] transition-all duration-500 group-hover:shadow-[0_0_16px_rgba(222,201,167,0.08)]">
            <Icon size={18} className="text-[var(--text-tertiary)] group-hover:text-[var(--text-secondary)] transition-colors duration-500" />
          </div>
          <h3 className="font-serif text-[17px] font-semibold mb-2.5 group-hover:text-[var(--text-primary)] transition-colors">{feature.title}</h3>
          <p className="text-sm text-[var(--text-tertiary)] leading-relaxed">{feature.desc}</p>
        </div>
      </div>
    </TiltCard>
  );
}

/* ─── Landing Page ─── */
export default function LandingPage() {
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.97]);
  const heroY = useTransform(scrollYProgress, [0, 0.15], [0, 60]);
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });

  return (
    <div className="bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-hidden">
      {/* ─── Hero ─── */}
      <motion.section
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
      >
        {/* 3D Particle Background */}
        <ParticleHero />

        {/* Animated gradient mesh */}
        <GradientMesh intensity={0.8} />

        {/* Particle field with mouse parallax */}
        <ParticleField count={80} mouseInfluence={0.015} />

        {/* Floating orbs for depth */}
        <FloatingOrbs count={4} />

        {/* Animated color gradient overlay */}
        <div className="absolute inset-0 pointer-events-none z-0 animate-gradient-shift" style={{
          background: 'linear-gradient(135deg, rgba(88,28,135,0.08) 0%, rgba(30,58,138,0.06) 25%, rgba(15,23,42,0) 50%, rgba(88,28,135,0.05) 75%, rgba(30,58,138,0.08) 100%)',
          backgroundSize: '400% 400%',
        }} />

        {/* Vignette overlay */}
        <div className="absolute inset-0 pointer-events-none z-[1]" style={{
          background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%)',
        }} />

        <motion.div style={{ y: heroY }} className="relative z-10 text-center px-6 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 px-4 py-1.5 bg-[var(--bg-hover)] border border-[var(--border-secondary)] rounded-full mb-8 pulse-ring"
            >
              <Sparkles size={12} className="text-[var(--text-tertiary)]" />
              <span className="text-[11px] text-[var(--text-tertiary)] tracking-wider uppercase">AI-Powered Career Platform</span>
            </motion.div>

            <h1 className="font-serif text-5xl md:text-7xl lg:text-[5.2rem] font-semibold leading-[0.95] tracking-[-0.02em] mb-8">
              <motion.span
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="block"
              >
                <TextScramble text="Stop searching." delay={400} />
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="block text-[var(--text-muted)]"
              >
                <TextScramble text="Start matching." delay={800} />
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="text-lg md:text-xl text-[var(--text-tertiary)] max-w-2xl mx-auto mb-12 leading-relaxed"
            >
              Rolio uses your skills, experience, and career goals to find opportunities that actually fit you
              — then explains exactly why.
            </motion.p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.9 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-5"
          >
            <MagneticButton href="/signup" className="btn-premium group bg-[var(--accent)] text-[var(--text-inverse)] px-8 py-4 rounded-sm font-medium text-[11.5px] uppercase tracking-[0.14em] flex items-center gap-2.5">
              Find Your Next Job
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
            </MagneticButton>
            <a
              href="#how-it-works"
              className="text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors duration-300 flex items-center gap-1"
            >
              See How It Works
              <ChevronRight size={14} />
            </a>
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 0.5 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10"
        >
          <div className="w-5 h-8 border border-[var(--border-secondary)] rounded-full flex justify-center pt-2">
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="w-[3px] h-[3px] bg-[var(--bg-active)] rounded-full"
            />
          </div>
        </motion.div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black to-transparent pointer-events-none z-10" />
      </motion.section>

      {/* ─── Stats bar ─── */}
      <ParallaxSection speed={0.1} className="py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.015] to-transparent pointer-events-none" />
        <div className="absolute inset-0 border-y border-[var(--border-primary)] pointer-events-none" />
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 relative z-10">
          <AnimatedStat value="Explainable" label="Match scores" delay={0} />
          <AnimatedStat value="Private" label="Cookie auth" delay={0.1} />
          <AnimatedStat value="Focused" label="Application tracking" delay={0.2} />
          <AnimatedStat value="Built-in" label="Resume intelligence" delay={0.3} />
        </div>
      </ParallaxSection>

      {/* ─── How It Works ─── */}
      <section id="how-it-works" className="py-28 md:py-36 relative">
        <FloatingOrbs count={2} className="opacity-30" />
        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <FadeInSection>
            <p className="text-xs tracking-[0.3em] text-[var(--text-muted)] mb-4 uppercase">Process</p>
            <h2 className="font-serif text-3xl md:text-5xl font-semibold tracking-tight mb-16">
              How Rolio works
            </h2>
          </FadeInSection>

          <div className="grid md:grid-cols-2 gap-4">
            {steps.map((step, i) => (
              <FadeInSection key={step.num} delay={i * 0.1}>
                <div className="p-8 md:p-10 bg-[var(--bg-card)] border border-[var(--border-primary)] hover:border-[var(--border-secondary)] rounded-sm transition-colors duration-500 group relative overflow-hidden hover-lift">
                  {/* Subtle corner glow */}
                  <div className="absolute top-0 right-0 w-40 h-40 bg-[var(--bg-hover)] rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
                  <div className="flex items-start gap-6">
                    <div className="relative">
                      <span className="text-[11px] text-[var(--text-muted)] font-mono tracking-wider block mb-2">{step.num}</span>
                      <div className="w-12 h-12 rounded-sm bg-[var(--bg-hover)] border border-[var(--border-secondary)] flex items-center justify-center group-hover:bg-[var(--bg-active)] group-hover:border-[var(--border-secondary)] transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(222,201,167,0.08)]">
                        <step.icon size={20} className="text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition-colors duration-500" />
                      </div>
                    </div>
                    <div className="relative z-10">
                      <h3 className="text-lg font-semibold mb-3 group-hover:text-[var(--text-primary)] transition-colors">{step.title}</h3>
                      <p className="text-sm text-[var(--text-tertiary)] leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                </div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Features ─── */}
      <ParallaxSection speed={0.06}>
      <section id="features" className="py-28 md:py-36 border-t border-[var(--border-primary)] relative">
        <div className="max-w-6xl mx-auto px-6">
          <FadeInSection>
            <p className="text-xs tracking-[0.3em] text-[var(--text-muted)] mb-4 uppercase">Features</p>
            <h2 className="font-serif text-3xl md:text-5xl font-semibold tracking-tight mb-16">
              Built for real job seekers
            </h2>
          </FadeInSection>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, i) => (
              <FadeInSection key={feature.title} delay={i * 0.06}>
                <BentoCard feature={feature} index={i} />
              </FadeInSection>
            ))}
          </div>
        </div>      </section>
      </ParallaxSection>


      {/* ─── Field reports (testimonials) ─── */}
      <section className="py-24 md:py-28 border-t border-[var(--border-primary)] relative">
        <div className="max-w-6xl mx-auto px-6">
          <FadeInSection>
            <p className="font-mono text-[10px] tracking-[0.24em] text-[var(--text-muted)] mb-4 uppercase">Field reports</p>
            <h2 className="font-serif text-3xl md:text-5xl font-semibold tracking-tight mb-16">
              Quiet software, loud results
            </h2>
          </FadeInSection>

          <div className="grid md:grid-cols-3 gap-10">
            {testimonials.map((t, i) => (
              <FadeInSection key={t.name} delay={i * 0.08}>
                <figure className="h-full flex flex-col border-t border-[var(--border-secondary)] pt-6">
                  <span className="font-serif text-4xl leading-none text-[var(--text-muted)] select-none" aria-hidden>&ldquo;</span>
                  <blockquote className="font-serif text-[17px] leading-[1.65] text-[var(--text-secondary)] mt-3 flex-1">
                    {t.quote}
                  </blockquote>
                  <figcaption className="mt-6">
                    <p className="text-[13px] text-[var(--text-primary)]">{t.name}</p>
                    <p className="font-mono text-[9.5px] tracking-[0.14em] uppercase text-[var(--text-muted)] mt-1.5">{t.role}</p>
                  </figcaption>
                </figure>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className="py-24 md:py-28 border-t border-[var(--border-primary)] relative">
        <div className="max-w-3xl mx-auto px-6">
          <FadeInSection>
            <p className="font-mono text-[10px] tracking-[0.24em] text-[var(--text-muted)] mb-4 uppercase">Questions</p>
            <h2 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight mb-12">
              The things people ask first
            </h2>
          </FadeInSection>

          <div className="border-t border-[var(--border-secondary)]">
            {faqs.map((f, i) => (
              <FadeInSection key={f.q} delay={i * 0.05}>
                <details className="group border-b border-[var(--border-secondary)] py-5">
                  <summary className="flex items-center justify-between gap-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span className="font-serif text-[17px] text-[var(--text-primary)] leading-snug">{f.q}</span>
                    <span className="font-mono text-[15px] text-[var(--text-muted)] group-open:hidden select-none" aria-hidden>+</span>
                    <span className="font-mono text-[15px] text-[var(--ember)] hidden group-open:block select-none" aria-hidden>&minus;</span>
                  </summary>
                  <p className="text-[14px] leading-[1.75] text-[var(--text-tertiary)] mt-3 pr-10">{f.a}</p>
                </details>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Technical foundations ─── */}
      <section className="py-12 border-y border-[var(--border-primary)] overflow-hidden">
        <div className="max-w-5xl mx-auto px-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-xs font-medium text-[var(--text-muted)] tracking-[0.16em] uppercase">
          {['Next.js + TypeScript', 'FastAPI + SQLAlchemy', 'PostgreSQL + Alembic', 'Secure cookie sessions', 'Explainable matching'].map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="py-32 md:py-40 relative">
        <FloatingOrbs count={3} className="opacity-40" />
        <div className="max-w-3xl mx-auto px-6 text-center relative z-10">
          <FadeInSection>
            <AnimatedBorder className="inline-block rounded-sm" speed={2}>
              <div className="px-12 py-16 md:px-20 md:py-20 bg-[var(--bg-card)] rounded-sm">
                <motion.div
                  initial={{ scale: 0.95 }}
                  whileInView={{ scale: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <h2 className="font-serif text-3xl md:text-5xl font-semibold tracking-tight mb-6">
                    Your next opportunity<br />should find you.
                  </h2>
                  <p className="text-[var(--text-tertiary)] mb-10 max-w-lg mx-auto leading-relaxed">
                    Build your profile, get matched with relevant opportunities, and manage your entire job search in one place.
                  </p>
                  <MagneticButton
                    href="/signup"
                    className="btn-premium inline-flex items-center gap-2 bg-[var(--accent)] text-[var(--text-inverse)] px-8 py-4 rounded-sm font-medium text-[11.5px] uppercase tracking-[0.14em]"
                  >
                    Get Started Free
                    <ArrowRight size={16} />
                  </MagneticButton>
                </motion.div>
              </div>
            </AnimatedBorder>
          </FadeInSection>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-[var(--border-primary)] py-12">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="font-serif text-[19px] font-semibold tracking-tight mb-4">
                RO<span className="text-[var(--text-tertiary)]">LIO</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Your career, intelligently matched.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-3">Product</h4>
              <div className="space-y-2">
                <a href="#how-it-works" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">How It Works</a>
                <a href="#features" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">Features</a>
                <Link href="/jobs" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">Browse Jobs</Link>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-3">Account</h4>
              <div className="space-y-2">
                <Link href="/login" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">Sign In</Link>
                <Link href="/signup" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">Sign Up</Link>
                <Link href="/profile" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">Profile</Link>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-3">Legal</h4>
              <div className="space-y-2">
                <Link href="/privacy" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">Privacy Policy</Link>
                <Link href="/terms" className="block text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] transition-colors">Terms of Service</Link>
              </div>
            </div>
          </div>
          <div className="border-t border-[var(--border-primary)] pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[var(--text-muted)]">© 2026 Rolio. All rights reserved.</p>
            <p className="text-xs text-[var(--text-muted)]">Built with intelligence</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
