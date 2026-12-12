import type { Metadata } from 'next';
import { AntdRegistry } from '@ant-design/nextjs-registry';

import { Providers } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://vibetools.dev'),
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
            <SiteHeader />
            <main style={{ minHeight: 'calc(100vh - 64px - 81px)' }}>{children}</main>
            <footer
              style={{
                borderTop: '1px solid rgba(15, 23, 42, 0.08)',
                background: '#fff',
                padding: '24px',
              }}
            >
              <div
                style={{
                  maxWidth: 1200,
                  margin: '0 auto',
                  color: '#64748b',
                  fontSize: 13,
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <span>VibeTools · 清单驱动 · 信任可查</span>
                <span>内容与清单以 GitHub 仓库为准</span>
              </div>
            </footer>
          </Providers>
        </AntdRegistry>
      </body>
    </html>
  );
}
