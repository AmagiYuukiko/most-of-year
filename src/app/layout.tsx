import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '年度之最 · MOST 2026 | 个人年度策展与海报生成器',
  description:
    '总结这一年最喜欢、最治愈、最惊喜、也最过誉和最讨厌的一切。支持动漫、影视、音乐、书籍免 Key 联网搜图与主观自由配图，一键生成年度杂志海报。',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#F7F1E5',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen antialiased selection:bg-[#C65336]/20 selection:text-[#2A2018]">
        {children}
      </body>
    </html>
  );
}
