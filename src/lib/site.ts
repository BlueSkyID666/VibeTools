/**
 * 站点绝对地址。
 *
 * 优先级：NEXT_PUBLIC_SITE_URL → Vercel 注入的 VERCEL_PROJECT_PRODUCTION_URL → 本地/默认域名。
 * Vercel 首次部署时域名未知，用它可避免 sitemap / canonical / OG 指向错误域名。
 */
function normalize(url: string): string {
  return url.replace(/\/+$/, '');
}

const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();

export const SITE_URL = normalize(
  configured || (vercelProduction ? `https://${vercelProduction}` : 'https://vibetools-liard.vercel.app'),
);
