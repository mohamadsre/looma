import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Allow the dev server to be opened through the Arena live-preview host.
  allowedDevOrigins: ['*.e2b.app'],
  // PGlite (and pg) resolve WASM/files via import.meta.url — keep them
  // external so Next loads them natively from node_modules at runtime.
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
};

export default nextConfig;
