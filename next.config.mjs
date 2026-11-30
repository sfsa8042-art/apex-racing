/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Profiling only: APEX_SOURCEMAPS=1 next build emits browser source maps (off by default).
  productionBrowserSourceMaps: process.env.APEX_SOURCEMAPS === "1",
  // Allow images from GitHub CDN (for release avatars etc.)
  images: {
    domains: ["avatars.githubusercontent.com", "github.com"],
  },
};

export default nextConfig;
