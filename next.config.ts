import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const isDev = process.env.NODE_ENV === "development";
const isTauriBuild = process.env.TAURI_BUILD === "1";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""} https://cdn.jsdelivr.net`,
  "worker-src 'self' blob: https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data: https://cdn.jsdelivr.net https://tessdata.projectnaptha.com https://unpkg.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join("; ");

const withPWA = withPWAInit({
  dest: "public",
  disable: isDev || isTauriBuild,
  register: true,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: false,
  extendDefaultRuntimeCaching: true,
  publicExcludes: ["!pwa-tutorial/**/*"],
  workboxOptions: {
    disableDevLogs: true,
    skipWaiting: false,
    clientsClaim: true,
    exclude: [/\.map$/, /pwa-tutorial\//],
    runtimeCaching: [
      {
        // Cache persistente locale (30 giorni) per dizionari, core WASM e worker Tesseract.js
        // Scaricati solo al primo uso dell'OCR e poi eseguiti 100% offline.
        urlPattern:
          /^https:\/\/(cdn\.jsdelivr\.net\/npm\/(tesseract\.js|tesseract\.js-core|@tesseract\.js-data).*|tessdata\.projectnaptha\.com\/.*|unpkg\.com\/(tesseract\.js|tesseract\.js-core).*)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "tesseract-ocr-assets",
          expiration: {
            maxEntries: 30,
            maxAgeSeconds: 30 * 24 * 60 * 60,
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  turbopack: {},
  ...(isTauriBuild
    ? {
        output: "export",
        images: {
          unoptimized: true,
        },
      }
    : {
        async headers() {
          return [
            {
              source: "/(.*)",
              headers: [
                { key: "Content-Security-Policy", value: contentSecurityPolicy },
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "X-Frame-Options", value: "SAMEORIGIN" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
              ],
            },
          ];
        },
      }),
};

export default isTauriBuild ? nextConfig : withPWA(nextConfig);
