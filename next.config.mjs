/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    // Native/server-only packages stay out of the client and server bundles.
    serverComponentsExternalPackages: ["sharp", "@prisma/client", "bcryptjs"],
  },
  async redirects() {
    return [
      // URLs from the previous version of the admin panel.
      { source: "/admin/add-product", destination: "/admin/products/new", permanent: true },
      { source: "/admin/edit-product/:id", destination: "/admin/products/:id", permanent: true },
      { source: "/admin/settings", destination: "/admin/account", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
