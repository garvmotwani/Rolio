'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';

const footerLinks = {
  Product: [
    { label: 'Job Search', href: '/jobs' },
    { label: 'Applications', href: '/applications' },
    { label: 'Saved Jobs', href: '/saved' },
    { label: 'Settings', href: '/settings' },
  ],
  Account: [
    { label: 'Profile', href: '/profile' },
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Onboarding', href: '/onboarding' },
  ],
  Legal: [
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms of Service', href: '#' },
  ],
};

export default function Footer() {
  const pathname = usePathname();
  const isLanding = pathname === '/';

  // Don't show footer on landing page (it has its own footer)
  if (isLanding) return null;

  return (
    <footer className="border-t border-[var(--border-primary)] mt-20">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="font-serif text-[19px] font-semibold tracking-tight inline-block mb-3">
              RO<span className="text-[var(--text-tertiary)]">LIO</span>
            </Link>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[200px]">
              AI-powered career platform that matches you with your perfect role.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h3 className="text-[10px] uppercase tracking-[0.15em] text-[var(--text-muted)] font-medium mb-3">
                {category}
              </h3>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom */}
        <div className="mt-10 pt-6 border-t border-[var(--border-primary)] flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-[var(--text-muted)]">
            &copy; {new Date().getFullYear()} Rolio. All rights reserved.
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">
            Built with precision. Powered by AI.
          </p>
        </div>
      </div>
    </footer>
  );
}
