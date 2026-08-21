import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    // Warnings are surfaced in the terminal but don't fail the build
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Likewise for tsc errors during build
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: ["antd", "@ant-design/icons", "lucide-react"],
  },
  // Transpile Ant Design packages for better tree-shaking and faster builds
  transpilePackages: [
    "antd",
    "@ant-design/icons",
    "@ant-design/pro-components",
    "rc-util",
    "rc-pagination",
    "rc-picker",
  ],
};

export default nextConfig;
