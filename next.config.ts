import type { NextConfig } from "next";

// Production is served from the ROOT domain (https://onewaynepal.com/),
// so NEXT_PUBLIC_BASE_PATH should be EMPTY (or unset)→ basePath = "".

// If ever deployed to a sub-folder (e.g. /new), set it to the sub-path instead.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  basePath,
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
    // Admins can paste images from any https source, so allow all hosts.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
