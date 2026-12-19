import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";

// Every @ssgoi/* package is versioned in lockstep, so core's version is the
// SSGOI version. Read at build time; the site nav shows it.
const ssgoiVersion: string = JSON.parse(
  readFileSync(join(process.cwd(), "../../packages/core/package.json"), "utf8"),
).version;

function getLocalNetworkHosts() {
  return Object.values(networkInterfaces())
    .flatMap((interfaces) => interfaces ?? [])
    .filter((networkInterface) => {
      return (
        networkInterface.family === "IPv4" &&
        !networkInterface.internal &&
        networkInterface.address
      );
    })
    .map((networkInterface) => networkInterface.address);
}

const devHosts =
  process.env.NODE_ENV === "development" ? getLocalNetworkHosts() : [];

const nextConfig: NextConfig = {
  allowedDevOrigins: devHosts,
  env: { NEXT_PUBLIC_SSGOI_VERSION: ssgoiVersion },
  // // Keep previously-visited routes mounted (hidden via React <Activity>) on
  // // client navigation instead of unmounting them. ssgoi detects the
  // // display:none hide/show and runs page transitions on the real nodes,
  // // so navigation animations work with cached/kept-alive pages.
  // cacheComponents: true,
  async redirects() {
    return [
      ...[
        ["wave", "banana-music"],
        ["pocket", "mango-bank"],
      ].flatMap(([from, to]) => [
        {
          source: `/demo/${from}/:path*`,
          destination: `/demo/${to}/:path*`,
          permanent: true,
        },
        {
          source: `/showcase/${from}`,
          destination: `/showcase/${to}`,
          permanent: true,
        },
      ]),
      { source: "/showcase", destination: "/", permanent: true },
      // /docs/core-options duplicated Scroll behavior and Middleware and was
      // never in the sidebar. Its content lives on those two pages now.
      {
        source: "/docs/core-options",
        destination: "/docs/scroll-restoration",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
