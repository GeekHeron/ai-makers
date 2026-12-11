/**
 * 统一站点地址：本地用 NEXT_PUBLIC_SITE_URL 或 localhost；
 * Vercel 上自动识别部署域名，避免 sitemap/robots 输出 localhost。
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");

  // Vercel 生产域名（推荐变量），其次是当前部署域名（预览环境也有）。
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const vercelUrl = process.env.VERCEL_URL;
  const host = vercelProd || vercelUrl;
  if (host) return `https://${host.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;

  return "http://localhost:3000";
}
