'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore, apiGet, apiPost } from '@/lib/store';
import { motion, useInView } from 'framer-motion';
import {
  Target, FileText, Users, TrendingUp,
  ArrowRight, ChevronRight, Zap, Briefcase,
  Bookmark, Search
} from 'lucide-react';
import JobCard from '@/components/JobCard';
import TiltCard from '@/components/TiltCard';
import AnimatedCounter from '@/components/AnimatedCounter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import FloatingOrbs from '@/components/FloatingOrbs';
import VerifyEmailBanner from '@/components/VerifyEmailBanner';
import CompanyLogo from '@/components/CompanyLogo';
import ApplicationFunnel, { WeeklyActivity, ResponseRateRing } from '@/components/ApplicationFunnel';
import AnimatedBeam from '@/components/AnimatedBeam';
import MagneticRipple from '@/components/MagneticRipple';
import ParallaxSection from '@/components/ParallaxSection';
import dynamic from 'next/dynamic';

const SkillNetwork = dynamic(() => import('@/components/three/SkillNetwork'), { ssr: false });

interface DashboardData {
  greeting: string;
  name: string;
  strong_matches: number;
  total_applications: number;
  interviews: number;
  saved_jobs: number;
  profile_strength: number;
  recommended_jobs: any[];
  recent_applications: any[];
  profile_tips: string[];
  unread_notifications: number;
}

interface GapEntry {
  skill: string;
  jobs_missing: number;
  critical_jobs: number;
  avg_score_gain: number;
  importance: string;
}

interface GapResponse {
  gaps: GapEntry[];
  jobs_analyzed: number;
  strong_matches: number;
}

interface ActivityEvent {
  id: string;
  type: 'applied' | 'status' | 'email' | 'match';
  title: string;
  description: string;
  detail: string;
  job_title: string;
  company_name: string;
  job_id: number | null;
  created_at: string;
}

const LAST_SEEN_KEY = 'rolio_last_seen';

function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

function StatCard({ icon: Icon, label, value, isPercent, href }: {
  icon: any; label: string; value: number | string; isPercent?: boolean; href?: string;
}) {
  const numericValue = typeof value === 'number' ? value : parseInt(String(value).replace(/[^0-9]/g, '')) || 0;

  const content = (
    <TiltCard tiltAmount={4}>
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] hover:border-[var(--border-secondary)] rounded-sm p-5 transition-colors duration-500 relative overflow-hidden group">
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-5">
            <Icon size={15} className="text-[var(--text-muted)] group-hover:text-[var(--text-tertiary)] transition-colors duration-500" />
            <span className="font-mono text-[9px] tracking-[0.18em] uppercase text-[var(--text-muted)]">{label}</span>
          </div>
          <p className="font-serif text-[34px] leading-none tracking-tight text-[var(--text-primary)]">
            <AnimatedCounter end={numericValue} suffix={isPercent ? '%' : ''} />
          </p>
        </div>
      </div>
    </TiltCard>
  );

  if (href) {
    return <Link href={href} className="block">{content}</Link>;
  }
  return content;
}

export default function DashboardPage() {
  const { user, hydrated } = useAuthStore();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [gaps, setGaps] = useState<GapEntry[]>([]);
  const [gapStats, setGapStats] = useState({ jobs_analyzed: 0, strong_matches: 0 });
  const [activity, setActivity] = useState<ActivityEvent[]>([]);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }
    loadDashboard();
  }, [user, hydrated, router]);

  const loadDashboard = async () => {
    try {
      // Skill gaps load in parallel; failure is non-fatal (card hides)
      apiGet<GapResponse>('/api/analytics/skill-gaps')
        .then((g) => {
          setGaps(g.gaps || []);
          setGapStats({ jobs_analyzed: g.jobs_analyzed || 0, strong_matches: g.strong_matches || 0 });
        })
        .catch(() => {});

      // Activity feed — "What changed since my last visit?" Cursor is the
      // last-seen timestamp from localStorage (updated after each fetch).
      // Fire-and-forget alongside the main dashboard payload.
      const since = typeof window !== 'undefined' ? localStorage.getItem(LAST_SEEN_KEY) || '' : '';
      apiGet<{ events: ActivityEvent[] }>(
        `/api/analytics/activity${since ? `?since=${encodeURIComponent(since)}` : ''}`
      )
        .then((a) => {
          setActivity(a.events || []);
          localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
        })
        .catch(() => {});

      // Gmail auto-sync: fire-and-forget, backend no-ops when fresh/not
      // connected/already running. Keeps "What happened after I applied?"
      // current without a manual sync button.
      apiPost('/api/gmail/auto-sync', {}).catch(() => {});

      const result = await apiGet<DashboardData>('/api/dashboard');
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!hydrated || !user) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="space-y-6">
          <div className="skeleton h-10 w-80" />
          <div className="skeleton h-5 w-60" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-28 rounded-sm" />)}
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="space-y-6">
          <div className="skeleton h-10 w-80" />
          <div className="skeleton h-5 w-60" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-28 rounded-sm" />)}
          </div>
          <div className="grid lg:grid-cols-3 gap-6 mt-8">
            <div className="lg:col-span-2 space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="skeleton h-24 rounded-sm" />)}
            </div>
            <div className="space-y-4">
              <div className="skeleton h-40 rounded-sm" />
              <div className="skeleton h-32 rounded-sm" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <ErrorBoundary>
    <div className="max-w-6xl mx-auto px-6 py-10 relative">
      <FloatingOrbs count={2} className="opacity-20" />
      <motion.div variants={container} initial="hidden" animate="show" className="relative z-10">
        {/* Email verification nudge (unverified accounts only) */}
        {user.email_verified === false && (
          <motion.div variants={item}>
            <VerifyEmailBanner email={user.email} />
          </motion.div>
        )}

        {/* Header with parallax depth */}
        <ParallaxSection speed={0.08} className="mb-10">
          <motion.div variants={item}>
            <h1 className="font-serif text-[32px] md:text-[38px] font-semibold tracking-tight leading-[1.05] text-[var(--text-primary)]">
              {data.greeting}, {data.name?.split(' ')[0]}
            </h1>
            <p className="text-[var(--text-tertiary)] mt-2.5 text-[14px]">
              {data.strong_matches > 0
                ? `You have ${data.strong_matches} strong opportunit${data.strong_matches === 1 ? 'y' : 'ies'} waiting.`
                : 'Build your profile to discover matched opportunities.'
              }
            </p>
          </motion.div>
        </ParallaxSection>

        {/* Stats */}
        <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          <StatCard icon={Target} label="Strong Matches" value={data.strong_matches} href="/jobs" />
          <StatCard icon={FileText} label="Applications" value={data.total_applications} href="/applications" />
          <StatCard icon={Users} label="Interviews" value={data.interviews} href="/applications" />
          <StatCard icon={TrendingUp} label="Profile Strength" value={Math.round(data.profile_strength)} isPercent />
        </motion.div>

        {/* Skill Network (if profile has skills) */}
        <motion.div variants={item} className="mb-8">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-4 pb-0">
              <h2 className="font-serif text-[17px] font-semibold">Your skill network</h2>
              <Link href="/profile" className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] flex items-center gap-1 transition-colors">
                Edit skills <ChevronRight size={12} />
              </Link>
            </div>
            <div className="h-[320px]">
              <SkillNetwork
                skills={(() => {
                  const allSkills: string[] = [];
                  (data.recommended_jobs || []).forEach((job: any) => {
                    try {
                      const parsed = JSON.parse(job.skills_required || '[]');
                      allSkills.push(...parsed);
                    } catch {}
                  });
                  const fallback = ['Python', 'JavaScript', 'React', 'SQL', 'Node.js', 'TypeScript', 'Git', 'FastAPI', 'Java', 'Docker'];
                  const skills = allSkills.length > 0 ? allSkills : fallback;
                  const counts: Record<string, number> = {};
                  skills.forEach((s: string) => { counts[s] = (counts[s] || 0) + 1; });
                  const sorted = Object.entries(counts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([name, count]) => ({
                      name,
                      level: count >= 3 ? 'expert' : count >= 2 ? 'advanced' : 'intermediate',
                    }));
                  return sorted;
                })()}
                className="w-full h-full"
              />
            </div>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Recommended Jobs */}
            <motion.div variants={item}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-[17px] font-semibold">Recommended for you</h2>
                <Link href="/jobs" className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] flex items-center gap-1 transition-colors duration-200">
                  View all <ChevronRight size={12} />
                </Link>
              </div>
              {data.recommended_jobs.length > 0 ? (
                <div className="space-y-2.5">
                  {data.recommended_jobs.slice(0, 4).map((job: any, i: number) => (
                    <motion.div
                      key={job.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.08, duration: 0.5 }}
                    >
                      <JobCard key={job.id} job={job} onSaveChange={loadDashboard} />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-12 text-center">
                  <Target size={24} className="text-[var(--text-muted)] mx-auto mb-3" />
                  <p className="text-[var(--text-tertiary)] text-sm">No recommendations yet</p>
                  <p className="text-[var(--text-muted)] text-xs mt-1.5">Complete your profile to get matched</p>
                  <Link
                    href="/onboarding"
                    className="inline-flex items-center gap-1 mt-5 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors"
                  >
                    Build your profile <ArrowRight size={12} />
                  </Link>
                </div>
              )}
            </motion.div>

            {/* Recent Applications */}
            {activity.length > 0 && (
              <motion.div variants={item}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-[17px] font-semibold">What&rsquo;s new</h2>
                  <Link href="/applications" className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] flex items-center gap-1 transition-colors duration-200">
                    Applications <ChevronRight size={12} />
                  </Link>
                </div>
                <div className="space-y-2">
                  {activity.slice(0, 5).map((ev) => (
                    <ActivityRow key={ev.id} ev={ev} />
                  ))}
                </div>
              </motion.div>
            )}

            {/* Recent Applications (existing list) */}
            {data.recent_applications.length > 0 && (
              <motion.div variants={item}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-[17px] font-semibold">Recent applications</h2>
                  <Link href="/applications" className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] flex items-center gap-1 transition-colors duration-200">
                    View all <ChevronRight size={12} />
                  </Link>
                </div>
                <div className="space-y-2">
                  {data.recent_applications.map((app: any) => (
                    <Link
                      key={app.id}
                      href={`/jobs/${app.job_id}`}
                      className="flex items-center gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] hover:border-[var(--border-secondary)] rounded-sm p-4 transition-all duration-300 group"
                    >
                      <CompanyLogo src={app.company_logo} name={app.company_name || ''} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{app.job_title}</p>
                        <p className="text-xs text-[var(--text-tertiary)]">{app.company_name}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className={`text-[11px] px-2.5 py-1 rounded-full capitalize ${
                          app.status === 'interview' ? 'bg-[var(--bg-active)] text-[var(--text-primary)]' :
                          app.status === 'offer' ? 'bg-[var(--bg-active)] text-[var(--text-primary)]' :
                          'bg-[var(--bg-hover)] text-[var(--text-tertiary)]'
                        }`}>
                          {app.status}
                        </span>
                        <p className="text-[11px] text-[var(--text-muted)] mt-1.5">
                          {new Date(app.applied_at).toLocaleDateString()}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Analytics Section */}
            <motion.div variants={item}>
              <h2 className="font-serif text-[17px] font-semibold mb-4">Your analytics</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5">
                  <h4 className="text-[11px] text-[var(--text-tertiary)] uppercase tracking-wider mb-3">Application funnel</h4>
                  <ApplicationFunnel stages={[
                    { label: 'Saved', count: data.saved_jobs, color: 'bg-[var(--bg-active)]', percentage: 100 },
                    { label: 'Applied', count: data.total_applications, color: 'bg-[rgb(var(--accent-rgb)/0.50)]', percentage: data.total_applications > 0 ? (data.total_applications / Math.max(data.saved_jobs, 1)) * 100 : 0 },
                    { label: 'Interviews', count: data.interviews, color: 'bg-[var(--bg-active)]', percentage: data.interviews > 0 ? (data.interviews / Math.max(data.total_applications, 1)) * 100 : 0 },
                  ]} />
                </div>
                <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5">
                  <h4 className="text-[11px] text-[var(--text-tertiary)] uppercase tracking-wider mb-3">Weekly activity</h4>
                  <WeeklyActivity data={[3, 5, 2, 7, 4, 1, 2]} />
                </div>
                <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5 flex flex-col items-center justify-center">
                  <h4 className="text-[11px] text-[var(--text-tertiary)] uppercase tracking-wider mb-3">Response rate</h4>
                  <ResponseRateRing rate={data.total_applications > 0 ? Math.round((data.interviews / data.total_applications) * 100) : 0} />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <motion.div variants={item} className="space-y-4">
            {/* Profile Strength */}
            <TiltCard tiltAmount={3}>
              <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5">
                <h3 className="font-serif text-[15px] font-semibold mb-4">Profile Strength</h3>
                <div className="relative mb-4">
                  <div className="w-full h-1.5 bg-[var(--bg-hover)] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${data.profile_strength}%` }}
                      transition={{ duration: 1.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-[var(--accent)] rounded-full relative"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-[shimmer_2s_infinite]" style={{ backgroundSize: '200% 100%' }} />
                    </motion.div>
                  </div>
                </div>
                <p className="text-2xl font-bold">
                  <AnimatedCounter end={Math.round(data.profile_strength)} suffix="%" />
                </p>
                <Link
                  href="/profile"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-tertiary)] mt-2 inline-flex items-center gap-1 transition-colors duration-200"
                >
                  View profile <ChevronRight size={10} />
                </Link>
              </div>
            </TiltCard>

            {/* Skill Gaps — what to improve, with honest impact estimates */}
            {gaps.length > 0 && (
              <TiltCard tiltAmount={3}>
                <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5">
                  <h3 className="font-serif text-[15px] font-semibold mb-1 flex items-center gap-2">
                    <Target size={13} className="text-[var(--text-tertiary)]" />
                    Skills to improve
                  </h3>
                  <p className="text-[10px] text-[var(--text-muted)] mb-4">
                    From {gapStats.strong_matches} jobs scoring 60%+
                  </p>
                  <div className="space-y-3">
                    {gaps.slice(0, 4).map((g, i) => (
                      <motion.div
                        key={g.skill}
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + i * 0.05 }}
                        className="flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--text-secondary)] capitalize truncate">
                            {g.importance === 'critical' ? '● ' : '○ '}{g.skill}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)]">
                            missing from {g.jobs_missing} job{g.jobs_missing !== 1 ? 's' : ''}
                          </p>
                        </div>
                        {g.avg_score_gain > 0 && (
                          <span className="text-[10px] font-mono text-[var(--text-tertiary)] flex-shrink-0">
                            +{g.avg_score_gain.toFixed(1)}%
                          </span>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              </TiltCard>
            )}

            {/* Tips */}
            {data.profile_tips.length > 0 && (
              <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5">
                <h3 className="font-serif text-[15px] font-semibold mb-4 flex items-center gap-2">
                  <Zap size={13} className="text-[var(--text-tertiary)]" />
                  Improve your profile
                </h3>
                <div className="space-y-3">
                  {data.profile_tips.slice(0, 3).map((tip, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                      className="flex items-start gap-2.5"
                    >
                      <span className="text-[var(--text-muted)] text-[11px] mt-0.5 font-mono">{i + 1}.</span>
                      <p className="text-[12px] text-[var(--text-tertiary)] leading-relaxed">{tip}</p>
                    </motion.div>
                  ))}
                </div>
                <Link
                  href="/profile"
                  className="mt-4 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] flex items-center gap-1 transition-colors duration-200"
                >
                  Edit profile <ChevronRight size={10} />
                </Link>
              </div>
            )}

            {/* Quick Actions */}
            <MagneticRipple intensity={0.08}>
              <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5">
                <h3 className="font-serif text-[15px] font-semibold mb-3">Quick actions</h3>
                <div className="space-y-1">
                  {[
                    { href: '/jobs', icon: Search, label: 'Browse jobs' },
                    { href: '/saved', icon: Bookmark, label: `Saved jobs (${data.saved_jobs})` },
                    { href: '/applications', icon: FileText, label: 'My applications' },
                  ].map((action) => (
                    <Link
                      key={action.href}
                      href={action.href}
                      className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-[var(--bg-hover)] transition-all duration-200 text-sm text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] group press-scale"
                    >
                      <action.icon size={14} className="group-hover:text-[var(--text-tertiary)] transition-colors" />
                      {action.label}
                    </Link>
                  ))}
                </div>
              </div>
            </MagneticRipple>
          </motion.div>
        </div>
      </motion.div>
    </div>
    </ErrorBoundary>
  );
}

function ActivityRow({ ev }: { ev: ActivityEvent }) {
  const iconMap = {
    applied: FileText,
    status: TrendingUp,
    email: Users,
    match: Target,
  };
  const Icon = iconMap[ev.type] || Zap;
  const label = {
    applied: 'Applied',
    status: 'Status update',
    email: 'Email detected',
    match: 'New match',
  }[ev.type] || 'Update';

  const inner = (
    <div className="flex items-center gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] hover:border-[var(--border-secondary)] rounded-sm p-4 transition-all duration-300">
      <div className="w-8 h-8 rounded-lg bg-[var(--bg-hover)] flex items-center justify-center flex-shrink-0">
        <Icon size={13} className="text-[var(--text-tertiary)]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-[var(--text-secondary)] truncate">
          {ev.job_title || ev.title}
          {ev.company_name && <span className="text-[var(--text-tertiary)]"> · {ev.company_name}</span>}
        </p>
        <p className="text-[11px] text-[var(--text-muted)] truncate">
          {label}
          {ev.detail && ev.type !== 'match' && ` — ${ev.detail}`}
        </p>
      </div>
      {ev.type === 'match' && ev.detail && (
        <span className="text-xs font-mono text-[var(--text-tertiary)] flex-shrink-0">{ev.detail}</span>
      )}
      <span className="text-[10px] text-[var(--text-muted)] flex-shrink-0 w-14 text-right">{timeAgo(ev.created_at)}</span>
    </div>
  );

  if (ev.job_id) {
    return <Link href={`/jobs/${ev.job_id}`}>{inner}</Link>;
  }
  return inner;
}
