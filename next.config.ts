import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Crawlee reads package data files at runtime. Externalizing these packages
  // prevents Next.js from bundling them into server chunks without those files.
  serverExternalPackages: [
    '@crawlee/cheerio',
    '@crawlee/core',
    '@crawlee/http',
    'got-scraping',
    'header-generator'
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb'
    }
  }
};

export default nextConfig;
