/** @type {import('next').NextConfig} */
const nextConfig = { reactStrictMode: false, images: { unoptimized: true }, webpack: (c) => { c.resolve.fallback = { ...c.resolve.fallback, fs: false, path: false, os: false }; return c; } };
export default nextConfig;
