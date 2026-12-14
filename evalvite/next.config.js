/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // pdfkit resolves its standard fonts from its own package directory at
    // runtime, which breaks if the bundler inlines it.
    serverComponentsExternalPackages: ['@anthropic-ai/sdk', '@react-pdf/renderer', 'pdfkit'],
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
};

module.exports = nextConfig;
