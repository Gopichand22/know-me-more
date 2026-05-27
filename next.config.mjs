/** @type {import('next').NextConfig} */
const nextConfig = {
  // libSQL ships an optional native addon (used only for local file: URLs);
  // keep it external so the bundler doesn't try to bundle it.
  serverExternalPackages: ["@libsql/client", "libsql"],
  // Hide the floating Next.js dev-tools indicator ("N" bubble) in development.
  devIndicators: false,
};

export default nextConfig;
