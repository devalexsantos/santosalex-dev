import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Pages merged into /about (and the removed Recruiter Mode) keep their old
// URLs alive with permanent redirects, for both locales.
const LEGACY_REDIRECTS: Array<[from: string, to: string]> = [
  ["stack", "about#stack"],
  ["how-i-build", "about#how-i-build"],
  ["contact", "about#contact"],
  ["recruiter", ""],
];

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return LEGACY_REDIRECTS.map(([from, to]) => ({
      source: `/:locale(pt-BR|en)/${from}`,
      destination: `/:locale${to ? `/${to}` : ""}`,
      permanent: true,
    }));
  },
  images: {
    // Project / post coverImage URLs come from admin form input. Permissive
    // remotePatterns lets next/image optimize whatever host the admin uses
    // (Cloudflare Images, S3, Unsplash, etc.) without per-host config.
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
};

export default withNextIntl(nextConfig);
