import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const SUPABASE = "https://bhbgkhyewxaacqnjltwr.supabase.co";
// Office geofence picker (admin attendance): Geoapify tiles + geocoding, OSM tiles as fallback.
const MAP_TILES = "https://maps.geoapify.com https://tile.openstreetmap.org";
const GEOCODING = "https://api.geoapify.com";

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      isDev
        ? "script-src 'self' 'unsafe-eval' 'unsafe-inline'"
        : "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: ${SUPABASE} ${MAP_TILES}`,
      `connect-src 'self' ${SUPABASE} wss://bhbgkhyewxaacqnjltwr.supabase.co ${GEOCODING}`,
      "font-src 'self' data:",
      // 'self' blob: kept from the old child-src fallback; Supabase = signed PDF previews (DocumentViewerModal)
      `frame-src 'self' blob: ${SUPABASE}`,
      "worker-src 'self' blob:",
      "child-src 'self' blob:",
      "frame-ancestors 'none'",
    ].join("; "),
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(self), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "bhbgkhyewxaacqnjltwr.supabase.co",
        pathname: "/storage/v1/object/**",
      },
    ],
  },
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.*.*",
    "10.*.*.*",
    "*.trycloudflare.com",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/students",
        destination: "/candidates",
        permanent: true,
      },
      {
        source: "/students/:path*",
        destination: "/candidates/:path*",
        permanent: true,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
