import path from "node:path";

import type { NextConfig } from "next";
import { createMDX } from 'fumadocs-mdx/next'

// Cloudflare Workers lane (scripts/deploy-cloudflare.sh sets CF_WORKERS=1): OpenNext bundles the
// server into one Worker, so Prisma stays bundled and the image optimizer is off. fumadocs-mdx
// compiles content/** into .source/ at build time; the registry and ComponentSource disk reads
// only run during prerender (their pages are force-static), never in the Worker.
const CF_WORKERS = Boolean(process.env.CF_WORKERS);

const nextConfig: NextConfig = {
  // The image optimizer would need Cloudflare Images (paid) on Workers: serve originals.
  ...(CF_WORKERS ? { images: { unoptimized: true } } : {}),
  // Workers can't compile WebAssembly from bytes, so Prisma's workerd runtime imports its query
  // compiler as `./query_compiler_fast_bg.wasm?module`. Keep that a runtime import with an
  // absolute path so OpenNext marks it external and wrangler uploads the .wasm as a module.
  ...(CF_WORKERS
    ? {
        webpack: (config: { externals?: unknown }, { isServer }: { isServer: boolean }) => {
          if (!isServer) return config;
          const existing = config.externals ? (Array.isArray(config.externals) ? config.externals : [config.externals]) : [];
          config.externals = [
            ...existing,
            ({ request, context }: { request?: string; context?: string }, callback: (err?: Error | null, result?: string) => void) => {
              if (request?.endsWith(".wasm?module") && context) {
                const file = path.resolve(context, request.slice(0, -"?module".length));
                return callback(null, `import ${file}?module`);
              }
              callback();
            },
          ];
          return config;
        },
      }
    : {}),
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,

  // The first table and auth pages are gone; these installable blocks took their place.
  redirects: async () => [
    { source: "/:lang(en|ar)/blocks/table", destination: "/:lang/blocks/resource-table", permanent: false },
    { source: "/:lang(en|ar)/blocks/auth", destination: "/:lang/blocks/auth-flow", permanent: false },
  ],

  experimental: {
    optimizePackageImports: ["@assistant-ui/react", "@radix-ui/react-icons"],
  },

  generateBuildId: async () => {
    return 'build-' + Date.now();
  },
};

const withMDX = createMDX()

export default withMDX(nextConfig);
