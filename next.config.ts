import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // Ruang untuk foto bukti pembayaran; batas Vercel sendiri 4,5 MB.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  serverExternalPackages: ["@react-pdf/renderer", "exceljs"],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
