'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore, apiGet, apiPost, apiFetch } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Download, Sparkles, ArrowLeft, Loader2, Briefcase,
  GraduationCap, Code, Target, RefreshCw, Copy, Check, ChevronDown, Printer
} from 'lucide-react';
import FloatingOrbs from '@/components/FloatingOrbs';
import TiltCard from '@/components/TiltCard';

interface ResumeData {
  summary: string;
  contact?: { location?: string; email?: string; phone?: string };
  experience: Array<{ company: string; title: string; start?: string; end?: string; bullets: string[] }>;
  education: Array<{ institution: string; degree: string; field: string; year: string }>;
  skills: string[];
}

interface Job {
  id: number;
  title: string;
  company_name: string;
  skills_required: string;
}

export default function ResumeBuilderPage() {
  const { user, hydrated } = useAuthStore();
  const router = useRouter();
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'edit'>('preview');
  const [provider, setProvider] = useState('');

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }
    loadJobs();
  }, [user, hydrated, router]);

  const loadJobs = async () => {
    try {
      const data = await apiGet<{ jobs: Job[] }>('/api/jobs?limit=20');
      setJobs(data.jobs || []);
    } catch {}
  };

  const generateResume = async () => {
    setLoading(true);
    try {
      const result = await apiPost<{ resume: ResumeData; provider: string; tailored_for: string | null }>(
        '/api/resume-builder/generate',
        { job_id: selectedJob }
      );
      setResume(result.resume);
      setProvider(result.provider);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!resume) return;
    const text = formatResumeText(resume);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadPDF = () => {
    if (!resume) return;
    const name = user?.name || 'Resume';
    const contact = [
      resume.contact?.location || (user as any)?.location,
      (user as any)?.email,
      resume.contact?.phone,
    ].filter(Boolean).join('  ·  ');

    const experienceHTML = (resume.experience || []).map(e => `
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <div><strong style="font-size:14px">${e.title}</strong> <span style="color:#666;font-size:13px">— ${e.company}</span></div>
          ${(e.start || e.end) ? `<span style="font-size:11px;color:#999">${[e.start, e.end].filter(Boolean).join(' – ')}</span>` : ''}
        </div>
        <ul style="margin:6px 0 0 18px;padding:0">${e.bullets.map(b => `<li style="font-size:12px;color:#444;margin-bottom:3px;line-height:1.5">${b}</li>`).join('')}</ul>
      </div>`).join('');

    const educationHTML = (resume.education || []).map(e => `
      <div style="display:flex;justify-content:space-between;margin-bottom:4px">
        <div><strong style="font-size:13px">${e.degree}</strong>${e.field ? ` <span style="color:#666">in ${e.field}</span>` : ''} <span style="color:#999;font-size:12px">— ${e.institution}</span></div>
        ${e.year ? `<span style="font-size:11px;color:#bbb">${e.year}</span>` : ''}
      </div>`).join('');

    const skillsHTML = (resume.skills || []).map(s =>
      `<span style="display:inline-block;padding:2px 8px;margin:2px;border:1px solid #ddd;border-radius:4px;font-size:11px;color:#333">${s}</span>`
    ).join('');

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${name} - Resume</title>
      <style>
        @page { margin: 0.6in; size: letter; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Georgia', 'Times New Roman', serif; color: #222; line-height: 1.5; }
        h1 { font-size: 22px; text-align: center; margin-bottom: 2px; letter-spacing: 1px; }
        .contact { text-align: center; font-size: 11px; color: #666; margin-bottom: 16px; padding-bottom: 10px; border-bottom: 1px solid #ddd; }
        h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #888; border-bottom: 1px solid #eee; padding-bottom: 4px; margin: 18px 0 10px; }
        p.summary { font-size: 12px; color: #444; line-height: 1.6; }
      </style></head><body>
      <h1>${name.toUpperCase()}</h1>
      <div class="contact">${contact}</div>
      ${resume.summary ? `<h2>Professional Summary</h2><p class="summary">${resume.summary}</p>` : ''}
      ${resume.experience?.length ? `<h2>Experience</h2>${experienceHTML}` : ''}
      ${resume.education?.length ? `<h2>Education</h2>${educationHTML}` : ''}
      ${resume.skills?.length ? `<h2>Skills</h2><div>${skillsHTML}</div>` : ''}
    </body></html>`;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      setTimeout(() => { printWindow.print(); }, 300);
    }
  };

  const formatResumeText = (r: ResumeData): string => {
    let text = '';
    if (user) {
      text += `${user.name?.toUpperCase()}\n`;
      const contact = [
        r.contact?.location || (user as any).location,
        (user as any).email,
        r.contact?.phone,
      ].filter(Boolean).join(' | ');
      if (contact) text += `${contact}\n`;
      text += '\n';
    }
    if (r.summary) text += `PROFESSIONAL SUMMARY\n${r.summary}\n\n`;
    if (r.experience?.length) {
      text += 'EXPERIENCE\n';
      r.experience.forEach(e => {
        const dates = [e.start, e.end].filter(Boolean).join(' – ');
        text += `${e.title} — ${e.company}${dates ? ` (${dates})` : ''}\n`;
        e.bullets.forEach(b => text += `  • ${b}\n`);
        text += '\n';
      });
    }
    if (r.education?.length) {
      text += 'EDUCATION\n';
      r.education.forEach(e => {
        text += `${e.degree}${e.field ? ' in ' + e.field : ''} — ${e.institution}${e.year ? ' (' + e.year + ')' : ''}\n`;
      });
      text += '\n';
    }
    if (r.skills?.length) {
      text += `SKILLS\n${r.skills.join(' · ')}\n`;
    }
    return text;
  };

  if (!hydrated || !user) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="space-y-4">
          <div className="skeleton h-8 w-48" />
          <div className="skeleton h-60 rounded-sm" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 relative">
      <FloatingOrbs count={2} className="opacity-15" />

      <div className="relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text-tertiary)] mb-4 transition-colors">
            <ArrowLeft size={14} /> Back to profile
          </Link>
          <h1 className="font-serif text-[32px] font-semibold tracking-tight">AI Resume Builder</h1>
          <p className="text-[var(--text-tertiary)] mt-2">
            Generate a tailored, ATS-friendly resume using AI
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Controls */}
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-4"
          >
            {/* Job selection */}
            <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-5">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Target size={14} className="text-[var(--text-tertiary)]" />
                Tailor for job
              </h3>
              <p className="text-xs text-[var(--text-muted)] mb-3">
                Optionally select a job to tailor your resume
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                <button
                  onClick={() => setSelectedJob(null)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${
                    selectedJob === null
                      ? 'bg-[var(--bg-active)] text-[var(--text-primary)] border border-[var(--border-secondary)]'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-transparent'
                  }`}
                >
                  General resume
                </button>
                {jobs.map(job => (
                  <button
                    key={job.id}
                    onClick={() => setSelectedJob(job.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${
                      selectedJob === job.id
                        ? 'bg-[var(--bg-active)] text-[var(--text-primary)] border border-[var(--border-secondary)]'
                        : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-transparent'
                    }`}
                  >
                    <span className="font-medium">{job.title}</span>
                    <span className="text-[var(--text-muted)] ml-1.5">@ {job.company_name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Generate button */}
            <button
              onClick={generateResume}
              disabled={loading}
              className="w-full bg-[var(--accent)] text-[var(--text-inverse)] py-3 rounded-sm font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[var(--text-primary)] transition-all disabled:opacity-50 shadow-[0_0_24px_rgba(222,201,167,0.08)]"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Sparkles size={16} />
              )}
              {loading ? 'Generating...' : 'Generate Resume'}
            </button>

            {/* Actions */}
            {resume && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2"
              >
                <button
                  onClick={downloadPDF}
                  className="w-full px-4 py-2.5 rounded-sm text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] border border-[var(--border-secondary)] hover:border-[var(--border-secondary)] flex items-center justify-center gap-2 transition-all bg-[var(--bg-hover)]"
                >
                  <Printer size={14} />
                  Download PDF
                </button>
                <button
                  onClick={copyToClipboard}
                  className="w-full px-4 py-2.5 rounded-sm text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] border border-[var(--border-secondary)] hover:border-[var(--border-secondary)] flex items-center justify-center gap-2 transition-all"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied!' : 'Copy to clipboard'}
                </button>
                <button
                  onClick={generateResume}
                  className="w-full px-4 py-2.5 rounded-sm text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] border border-[var(--border-secondary)] hover:border-[var(--border-secondary)] flex items-center justify-center gap-2 transition-all"
                >
                  <RefreshCw size={14} />
                  Regenerate
                </button>
                {provider && (
                  <p className="text-[10px] text-[var(--text-muted)] text-center">
                    Generated by {provider}
                  </p>
                )}
              </motion.div>
            )}
          </motion.div>

          {/* Resume preview */}
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            {resume ? (
              <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm overflow-hidden">
                {/* Tab bar */}
                <div className="flex border-b border-[var(--border-primary)]">
                  <button
                    onClick={() => setActiveTab('preview')}
                    className={`px-5 py-3 text-xs font-medium transition-colors ${
                      activeTab === 'preview' ? 'text-[var(--text-primary)] border-b border-[var(--accent)]' : 'text-[var(--text-tertiary)] hover:text-[var(--text-tertiary)]'
                    }`}
                  >
                    Preview
                  </button>
                  <button
                    onClick={() => setActiveTab('edit')}
                    className={`px-5 py-3 text-xs font-medium transition-colors ${
                      activeTab === 'edit' ? 'text-[var(--text-primary)] border-b border-[var(--accent)]' : 'text-[var(--text-tertiary)] hover:text-[var(--text-tertiary)]'
                    }`}
                  >
                    Raw text
                  </button>
                </div>

                <div className="p-8">
                  {activeTab === 'preview' ? (
                    <div className="space-y-8">
                      {/* Name + contact header */}
                      <div className="text-center pb-6 border-b border-[var(--border-secondary)]">
                        <h2 className="font-serif text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">{user?.name}</h2>
                        <p className="text-xs text-[var(--text-tertiary)] mt-1">
                          {[
                            resume.contact?.location || (user as any)?.location,
                            (user as any)?.email,
                            resume.contact?.phone,
                          ].filter(Boolean).join('  ·  ')}
                        </p>
                      </div>

                      {/* Summary */}
                      {resume.summary && (
                        <section>
                          <h3 className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-3 flex items-center gap-2">
                            <FileText size={12} /> Professional Summary
                          </h3>
                          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{resume.summary}</p>
                        </section>
                      )}

                      {/* Experience */}
                      {resume.experience?.length > 0 && (
                        <section>
                          <h3 className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Briefcase size={12} /> Experience
                          </h3>
                          <div className="space-y-5">
                            {resume.experience.map((exp, i) => (
                              <div key={i}>
                                <div className="flex items-baseline gap-2 mb-2">
                                  <span className="text-sm font-semibold text-[var(--text-primary)]">{exp.title}</span>
                                  <span className="text-xs text-[var(--text-tertiary)]">— {exp.company}</span>
                                  {(exp.start || exp.end) && (
                                    <span className="text-[10px] text-[var(--text-muted)] ml-auto">
                                      {[exp.start, exp.end].filter(Boolean).join(' – ')}
                                    </span>
                                  )}
                                </div>
                                <ul className="space-y-1.5 ml-1">
                                  {exp.bullets.map((bullet, j) => (
                                    <li key={j} className="text-xs text-[var(--text-tertiary)] leading-relaxed flex items-start gap-2">
                                      <span className="text-[var(--text-muted)] mt-1.5">•</span>
                                      {bullet}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Education */}
                      {resume.education?.length > 0 && (
                        <section>
                          <h3 className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-3 flex items-center gap-2">
                            <GraduationCap size={12} /> Education
                          </h3>
                          <div className="space-y-2">
                            {resume.education.map((edu, i) => (
                              <div key={i} className="flex items-baseline gap-2">
                                <span className="text-sm text-[var(--text-secondary)] font-medium">{edu.degree}</span>
                                {edu.field && <span className="text-xs text-[var(--text-tertiary)]">in {edu.field}</span>}
                                <span className="text-xs text-[var(--text-muted)]">— {edu.institution}</span>
                                {edu.year && <span className="text-xs text-[var(--text-muted)] ml-auto">{edu.year}</span>}
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Skills */}
                      {resume.skills?.length > 0 && (
                        <section>
                          <h3 className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Code size={12} /> Skills
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {resume.skills.map((skill, i) => (
                              <span key={i} className="px-2.5 py-1 bg-[var(--bg-hover)] border border-[var(--border-secondary)] rounded-lg text-xs text-[var(--text-secondary)]">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  ) : (
                    <pre className="text-xs text-[var(--text-tertiary)] leading-relaxed whitespace-pre-wrap font-mono">
                      {formatResumeText(resume)}
                    </pre>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-sm p-16 text-center">
                <div className="w-16 h-16 rounded-sm bg-[var(--bg-hover)] border border-[var(--border-primary)] flex items-center justify-center mx-auto mb-5">
                  <FileText size={28} className="text-[var(--text-muted)]" />
                </div>
                <h3 className="font-serif text-[17px] font-semibold mb-2">No resume generated yet</h3>
                <p className="text-sm text-[var(--text-tertiary)] max-w-sm mx-auto">
                  Click &ldquo;Generate Resume&rdquo; to create an AI-tailored, ATS-friendly resume from your profile
                </p>
                <div className="flex items-center justify-center gap-3 mt-6 text-xs text-[var(--text-muted)]">
                  <span className="flex items-center gap-1"><Sparkles size={12} /> AI-powered</span>
                  <span>•</span>
                  <span className="flex items-center gap-1"><Target size={12} /> Job-tailored</span>
                  <span>•</span>
                  <span className="flex items-center gap-1"><FileText size={12} /> ATS-optimized</span>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
