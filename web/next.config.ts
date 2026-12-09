import type { NextConfig } from "next";

const config: NextConfig = {
  // A static site: the design skill checks the built pages in out/, and Vercel serves them as files.
  output: "export",
  images: { unoptimized: true },
  // The shared packages ship TypeScript source.
  transpilePackages: ["@aevum-kit/aevum", "@twoweeks/sdk"],
};

export default config;
