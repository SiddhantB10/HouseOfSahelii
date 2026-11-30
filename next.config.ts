import type { NextConfig } from "next";

// Security headers on every page. A full Content-Security-Policy is left out on purpose:
// Razorpay, analytics and Next.js's own inline scripts would all need to be listed, and a
// mistake there silently breaks checkout.
const securityHeaders = [
  // Only load the site over HTTPS for the next two years (ignored on localhost).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Do not let other sites show the store inside a frame (stops click-jacking).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://api.razorpay.com\")" },
];

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Pages with personal details should never be stored by shared caches.
      {
        source: "/(account|admin|checkout|order)/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
