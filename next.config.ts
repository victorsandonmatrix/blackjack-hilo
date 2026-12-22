import type { NextConfig } from 'next';

// En GitHub Pages el sitio vive en /<repo>; el workflow pasa esa ruta por esta variable.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname },
};

export default config;
