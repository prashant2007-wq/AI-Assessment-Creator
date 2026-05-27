/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // Ensure Turbopack scans the frontend folder only (avoids parent-folder permission issues)
    root: __dirname
  }
};

module.exports = nextConfig;
