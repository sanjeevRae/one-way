import type { NextConfig } from "next";

// Production is served from the ROOT domain (https://onewaynepal.com/),
// so NEXT_PUBLIC_BASE_PATH should be EMPTY (or unset)→ basePath = "".

// If ever deployed to a sub-folder (e.g. /new), set it to the sub-path instead.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  basePath,
  experimental: {
    // The production host is a shared cPanel account with a small memory
    // limit: with the default worker count (one per reported CPU, 23 on
    // server51) the build's peak memory gets a worker killed (SIGABRT)
    // during static generation. Capping the build to 4 workers keeps the
    // peak well inside the account limit; local builds are unaffected in
    // behaviour, only slightly less parallel.
    cpus: 4,
  },
  // One Way rework: the pricing page moved to its Portuguese slug.
  // Keep the old English URL working forever with a permanent redirect.
  async redirects() {
    return [
      { source: "/pricing", destination: "/precos", permanent: true },
      // Presença Digital was folded into the other services in the R2
      // restructure; its page now redirects to the services index.
      { source: "/servicos/presenca-digital", destination: "/servicos", permanent: true },
    ];
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  images: {
    // Restricted to the hosts with real usage (audit F7): the site's own
    // domains and images.unsplash.com (the seeded testimonial avatars).
    // Every content image the components render goes through next/image
    // with `unoptimized` or a local path, and the one optimizer-processed
    // DB field (process step photos) holds local paths — so the wildcard
    // only ever exposed the /_next/image endpoint to arbitrary URLs.
    // Admin-pasted external images in unoptimized fields are unaffected:
    // the browser loads those directly, the optimizer is not involved.
    remotePatterns: [
      { protocol: "https", hostname: "onewaynepal.com" },
      { protocol: "https", hostname: "www.onewaynepal.com" },
      { protocol: "https", hostname: "test.onewaynepal.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  // Baseline security headers (CMS Phase 5B) — none were set anywhere
  // before. SAMEORIGIN keeps the site's own pages frameable by itself
  // while blocking cross-origin clickjacking.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
