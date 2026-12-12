'use client';

import { App, ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import type { ReactNode } from 'react';

const FONT_STACK =
  "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#2f54eb',
          colorInfo: '#2f54eb',
          colorLink: '#2f54eb',
          borderRadius: 10,
          borderRadiusLG: 16,
          colorBgLayout: '#f5f7fb',
          fontFamily: FONT_STACK,
        },
      }}
    >
      <App>{children}</App>
    </ConfigProvider>
  );
}
