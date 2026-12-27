import type { NextConfig } from "next";

function getConfiguredR2Hostname(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL?.trim() ||
    process.env.R2_PUBLIC_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.hostname : null;
  } catch {
    return null;
  }
}

const r2Hostname = getConfiguredR2Hostname();

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  {
    protocol: "https",
    hostname: "images.unsplash.com",
  },
  {
    protocol: "https",
    hostname: "media.hosochungcu.com",
  },
  {
    protocol: "https",
    hostname: "**.r2.dev",
  },
  {
    protocol: "https",
    hostname: "res.cloudinary.com",
  },
];

if (
  r2Hostname &&
  !remotePatterns.some((pattern) => pattern.hostname === r2Hostname)
) {
  remotePatterns.push({
    protocol: "https",
    hostname: r2Hostname,
  });
}

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "16mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/expertInsights/:path*",
        destination: "/expert-insights/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/projects/:slug.md",
          destination: "/api/llms/projects/:slug",
        },
        {
          source: "/expert-insights/:slug.md",
          destination: "/api/llms/articles/:slug",
        },
        {
          source: "/.well-known/oauth-protected-resource",
          destination: "/api/oauth/metadata/protected-resource",
        },
        {
          source: "/.well-known/oauth-protected-resource/api/mcp/internal",
          destination: "/api/oauth/metadata/protected-resource",
        },
        {
          source: "/.well-known/oauth-authorization-server",
          destination: "/api/oauth/metadata/authorization-server",
        },
      ],
    };
  },
  images: {
    remotePatterns,
  },
};

export default nextConfig;
