import type { Metadata } from 'next';
import './globals.css';
import LayoutClientWrapper from '@/components/shared/LayoutClientWrapper';

export const metadata: Metadata = {
  title: 'GameFide - Gamified Learning Platform',
  description: 'Learn Web Development and AI through games, streaks, quests, and epic end-of-module boss battles!',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full bg-zinc-950 text-zinc-100 antialiased">
      <body className="min-h-full flex flex-col">
        <LayoutClientWrapper>{children}</LayoutClientWrapper>
      </body>
    </html>
  );
}
