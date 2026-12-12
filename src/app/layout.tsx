import type { Metadata } from 'next';
import { AntdRegistry } from '@ant-design/nextjs-registry';

import { Providers } from '@/components/providers';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { SITE_URL } from '@/lib/site';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'VibeTools · 发现可信的工具',
    template: '%s · VibeTools',
  },
  description:
    'VibeTools 是一个工具目录：浏览器内工具、外部网站与桌面程序，清单驱动、信任可查。',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <AntdRegistry>
          <Providers>
            <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column' }}>
              <SiteHeader />
              <main style={{ flex: 1 }}>{children}</main>
              <SiteFooter />
            </div>
          </Providers>
        </AntdRegistry>
      </body>
    </html>
  );
}
