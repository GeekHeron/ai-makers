import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: __dirname,
  // 使用 next/image 时优先输出现代格式，减少图片体积。
  images: { formats: ["image/avif", "image/webp"] },
  // 本地验证时可用 NEXT_DIST_DIR 切换到独立目录，避免与编辑器/同步工具的 .next 清理冲突。
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // 合规信息：备案号与运营主体属于法律事实，必须由运营方据实填写，构建时注入。
  // 未填写时站点显示「待配置」，不会展示任何虚假备案信息。
  env: {
    NEXT_PUBLIC_ICP_NUMBER: process.env.NEXT_PUBLIC_ICP_NUMBER ?? "",
    NEXT_PUBLIC_POLICE_NUMBER: process.env.NEXT_PUBLIC_POLICE_NUMBER ?? "",
    NEXT_PUBLIC_OPERATOR_NAME: process.env.NEXT_PUBLIC_OPERATOR_NAME ?? "",
    NEXT_PUBLIC_USCC: process.env.NEXT_PUBLIC_USCC ?? "",
    NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
    NEXT_PUBLIC_COMPLAINT_PHONE: process.env.NEXT_PUBLIC_COMPLAINT_PHONE ?? "",
    NEXT_PUBLIC_AI_PROVIDER_NAME: process.env.NEXT_PUBLIC_AI_PROVIDER_NAME ?? "",
    NEXT_PUBLIC_AI_MODEL_NAME: process.env.NEXT_PUBLIC_AI_MODEL_NAME ?? "",
    NEXT_PUBLIC_TERMS_VERSION: process.env.NEXT_PUBLIC_TERMS_VERSION ?? "",
    NEXT_PUBLIC_TERMS_EFFECTIVE_DATE: process.env.NEXT_PUBLIC_TERMS_EFFECTIVE_DATE ?? "",
  },
};

export default nextConfig;
