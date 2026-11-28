
/** @type {import('next').NextConfig} */

const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "https://zuno-backend-y9rp.onrender.com/api/:path*"
      }
    ];
  }
};

export default nextConfig;
