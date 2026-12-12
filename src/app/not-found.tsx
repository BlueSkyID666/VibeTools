import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '96px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: 64, fontWeight: 800, color: '#2f54eb' }}>404</div>
      <h1 style={{ margin: '12px 0 8px', fontSize: 28 }}>页面不存在</h1>
      <p style={{ color: '#64748b', marginBottom: 24 }}>
        这个工具可能已被移除、改名，或者尚未通过清单校验。
      </p>
      <Link
        href="/"
        style={{
          display: 'inline-block',
          padding: '10px 18px',
          borderRadius: 10,
          background: '#2f54eb',
          color: '#fff',
          fontWeight: 600,
        }}
      >
        返回工具目录
      </Link>
    </div>
  );
}
