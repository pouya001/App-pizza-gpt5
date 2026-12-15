/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // pdfkit resolves its standard fonts from its own package directory at
    // runtime, which breaks if the bundler inlines it.
    serverComponentsExternalPackages: ['@anthropic-ai/sdk', '@react-pdf/renderer', 'pdfkit'],
    // pdfkit requires its font files by a computed path, so file tracing
    // cannot see them and leaves them out of the deployment bundle.
    outputFileTracingIncludes: {
      '/api/export/pdf': ['./node_modules/pdfkit/js/standard-fonts/**'],
    },
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
};

module.exports = nextConfig;
