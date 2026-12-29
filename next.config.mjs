/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    // pdfjs-dist only needs the native canvas package when rendering in Node
    config.resolve.alias.canvas = false
    return config
  },
}

export default nextConfig


