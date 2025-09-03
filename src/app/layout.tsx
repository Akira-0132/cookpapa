import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import NetworkErrorHandler from '@/components/ui/NetworkErrorHandler';
import ClientBody from '@/components/ui/ClientBody';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'CookPapa - 食材管理アプリ',
  description: '食材の在庫管理とレシピ提案を行うアプリ',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body 
        className={inter.className}
        suppressHydrationWarning={true}
      >
        <ErrorBoundary>
          <NetworkErrorHandler>
            <ClientBody className={inter.className}>
              {children}
            </ClientBody>
          </NetworkErrorHandler>
        </ErrorBoundary>
      </body>
    </html>
  );
}