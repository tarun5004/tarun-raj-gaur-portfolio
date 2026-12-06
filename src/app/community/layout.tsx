import type { ReactNode } from 'react';
import Link from 'next/link';
import localFont from 'next/font/local';
import './community.css';

const jakarta = localFont({ src: './fonts/jakarta.woff2', weight: '200 800', display: 'swap', variable: '--community-sans' });
const newsreader = localFont({ src: './fonts/newsreader-italic.woff2', weight: '200 800', style: 'italic', display: 'swap', variable: '--community-display' });

export default function CommunityLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`community-site ${jakarta.variable} ${newsreader.variable}`}>
      <header className="community-bar">
        <div className="community-shell">
          <Link href="/">Tarun Raj Gaur</Link>
          <nav aria-label="Community navigation">
            <Link href="/community">Community</Link>
            <Link href="/community/studio">Write</Link>
          </nav>
        </div>
      </header>
      <main className="community-shell community-main">{children}</main>
    </div>
  );
}
