/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@reloaded/shared', '@reloaded/db', '@reloaded/ui'],
};

export default nextConfig;
