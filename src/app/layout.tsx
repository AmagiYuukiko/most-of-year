import '@fontsource/archivo-black/latin-400.css';
import './headlines.css';
import './globals.css';
import './workspace.css';
import './winter.css';
import './print.css';
import './edition.css';
export const metadata = {
  title: 'MOST · 年度之最',
  description: '挑一份榜单，记录你这一年的热爱、惊喜与吐槽，做成专属年度海报。',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
