/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  // API routes grade answers against content/items, so ship those files with the functions.
  outputFileTracingIncludes: { '/api/**/*': ['./content/items/**/*', './content/cases/**/*'] },
};
export default nextConfig;
