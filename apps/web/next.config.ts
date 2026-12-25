import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Allow the dev server to be opened through the Arena live-preview host.
  allowedDevOrigins: ['*.e2b.app'],
};

export default nextConfig;
