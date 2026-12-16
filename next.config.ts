import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Google Maps (office geofence picker) needs these origins — per Google's CSP guide:
 * https://developers.google.com/maps/documentation/javascript/content-security-policy
 * They are allowed site-wide on purpose: the app navigates client-side, and a
 * document keeps the CSP of the first page loaded, so a CSP scoped to
 * /admin/attendance would not apply when reached from the sidebar.
 * Cost is low: script-src already needs 'unsafe-inline' (Next.js bootstrap).
 */
const GOOGLE_MAPS = {
  script: "https://*.googleapis.com https://*.gstatic.com *.google.com https://*.ggpht.com *.googleusercontent.com",
  img: "https://*.googleapis.com https://*.gstatic.com *.google.com *.googleusercontent.com",
  connect: "https://*.googleapis.com *.google.com https://*.gstatic.com",
  font: "https://fonts.gstatic.com",
  style: "https://fonts.googleapis.com",
  frame: "*.google.com",
};
const SUPABASE = "https://bhbgkhyewxaacqnjltwr.supabase.co";
const OSM_TILES = "https://tile.openstreetmap.org"; // fallback map when Google is unavailable

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      isDev
        ? `script-src 'self' 'unsafe-eval' 'unsafe-inline' ${GOOGLE_MAPS.script}`
        : `script-src 'self' 'unsafe-inline' ${GOOGLE_MAPS.script}`,
      `style-src 'self' 'unsafe-inline' ${GOOGLE_MAPS.style}`,
      `img-src 'self' data: blob: ${SUPABASE} ${OSM_TILES} ${GOOGLE_MAPS.img}`,
      `connect-src 'self' ${SUPABASE} wss://bhbgkhyewxaacqnjltwr.supabase.co ${GOOGLE_MAPS.connect} data: blob:`,
      `font-src 'self' data: ${GOOGLE_MAPS.font}`,
      // 'self' blob: kept from the old child-src fallback; Supabase = signed PDF previews (DocumentViewerModal)
      `frame-src 'self' blob: ${SUPABASE} ${GOOGLE_MAPS.frame}`,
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
