import type { NextConfig } from "next";

function getConfiguredR2Hostname(): string | null {
  const raw = process.env.R2_PUBLIC_BASE_URL?.trim();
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
    hostname: "media.hanoiestate.vn",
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
  async redirects() {
    return [
      {
        source: "/expertInsights/:path*",
        destination: "/expert-insights/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns,
  },
};

export default nextConfig;
