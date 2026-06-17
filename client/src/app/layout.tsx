import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mamz Arcade – Multiplayer Party Games',
  description: 'Real-time multiplayer party game hub. Play Scribble, UNO, Mafia and more with friends instantly!',
  authors: [{ name: 'Mamz', url: 'https://t.me/Mamad_shirali' }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="scanline-bg grid-bg min-h-screen">{children}</body>
    </html>
  );
}
