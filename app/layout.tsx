import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Website AI Assistant',
  description: 'Crawl a website and ask questions about its content with Gemini.'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
