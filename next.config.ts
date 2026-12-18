import type { NextConfig } from "next";

const config: NextConfig = {
  trailingSlash: true,
  // A stray lockfile in $HOME makes Next infer the wrong workspace root.
  outputFileTracingRoot: __dirname,
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/silhouettes/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default config;
