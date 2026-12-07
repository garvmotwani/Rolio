/** @type {import('next').NextConfig} */

// Server-side rewrite target for the same-origin /api proxy.
const BACKEND_ORIGIN = (
  process.env.BACKEND_ORIGIN || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'
).trim();

// Cross-origin API base, when one is configured. Production uses the
// same-origin rewrite below, so this is normally empty.
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/$/, '');
const IS_DEV = process.env.NODE_ENV !== 'production';

// Next's dev server needs eval for HMR; production bundles do not.
const SCRIPT_SRC = ["'self'", "'unsafe-inline'", IS_DEV ? "'unsafe-eval'" : '']
  .filter(Boolean)
  .join(' ');

// Only origins the app actually talks to. Anything extra here is a channel an
// injected script could use to pull in code or send data out.
const CONNECT_SRC = [
  "'self'",
  API_ORIGIN,
  IS_DEV ? 'http://localhost:8001' : '',
  IS_DEV ? 'ws://localhost:*' : '',
]
  .filter(Boolean)
  .join(' ');

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-XSS-Protection', value: '1; mode=block' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src ${SCRIPT_SRC}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://logo.clearbit.com",
      "font-src 'self' data:",
      `connect-src ${CONNECT_SRC}`,
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

const nextConfig = {
  // ESLint runs as a dedicated CI step (`npm run lint`); Next 16 no longer
  // accepts the build-time eslint option.
  // Required by the production Docker image, which runs the standalone server.
  output: 'standalone',
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'logo.clearbit.com' },
    ],
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  async rewrites() {
    return [
      // Same-origin API proxy: browser -> Next.js -> FastAPI. Auth cookies are
      // first-party on the frontend origin, which makes cookie auth work on
      // split-domain deployments (e.g. Vercel frontend + Render backend)
      // without third-party cookie issues.
      {
        source: '/api/:path*',
        destination: `${BACKEND_ORIGIN}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
