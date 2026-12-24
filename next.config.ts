import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "40mb",
    },
  },
  allowedDevOrigins: ["10.10.26.170", "localhost", "127.0.0.1"],
  images: {
    dangerouslyAllowLocalIP: true,

    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "i.pravatar.cc" },
      { protocol: "https", hostname: "i.ibb.co" },
      { protocol: "https", hostname: "randomuser.me" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "**.r2.dev" },
      // Local API (uploads served from http://localhost:5005/files/...)
      { protocol: "http", hostname: "localhost", port: "5005" },
      { protocol: "http", hostname: "68.178.164.48" },
      { protocol: "http", hostname: "10.10.26.159" },
      { protocol: "http", hostname: "10.10.26.173" },
      { protocol: "http", hostname: "31.97.58.125" },
      { protocol: "http", hostname: "192.168.2.51" },
      { protocol: "http", hostname: "31.97.103.122" },
      { protocol: "https", hostname: "api.nutsumo.com" },
      { protocol: "http", hostname: "api.nutsumo.com" },
      { protocol: "https", hostname: "api.ifundayiti.org" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async redirects() {
    return [
      {
        source: "/terms-and-conditions",
        destination: "/terms",
        permanent: true,
      },
      { source: "/terms-of-service", destination: "/terms", permanent: true },
      { source: "/privacy-policy", destination: "/privacy", permanent: true },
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
