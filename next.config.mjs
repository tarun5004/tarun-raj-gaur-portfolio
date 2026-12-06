import { readdirSync } from 'node:fs';

const portfolioMount = '/redesigned-portfolio';

const portfolioPages = ['work', 'notes'].flatMap(section => {
  const directory = new URL(`./portfolio/${section}/`, import.meta.url);
  return readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => {
      const route = `/${section}/${entry.name}`;
      return { source: route, destination: `${portfolioMount}${route}/index.html` };
    });
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: `${portfolioMount}/index.html` },
        { source: '/styles.css', destination: `${portfolioMount}/styles.css` },
        { source: '/app.js', destination: `${portfolioMount}/app.js` },
        { source: '/contact.js', destination: `${portfolioMount}/contact.js` },
        { source: '/assets/:path*', destination: `${portfolioMount}/assets/:path*` },
        ...portfolioPages,
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
