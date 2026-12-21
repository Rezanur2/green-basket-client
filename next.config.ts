import type { NextConfig } from "next"

const apiServer = process.env.API_SERVER_URL || "http://localhost:5000"

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/auth/:path*",
        destination: apiServer + "/api/auth/:path*",
      },
    ]
  },
}

export default nextConfig
