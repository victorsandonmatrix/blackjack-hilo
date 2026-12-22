import type { Metadata, Viewport } from 'next';
import { Cinzel, Inter, Space_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import { GameProvider } from '../src/ui/GameProvider.tsx';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const cinzel = Cinzel({ subsets: ['latin'], variable: '--font-cinzel' });
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk' });

const title = 'Hi-Lo — Entrenador de blackjack';
const description = 'Aprende a contar cartas con el sistema Hi-Lo jugando blackjack con fichas ficticias.';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: title, template: '%s · Hi-Lo' },
  description,
  openGraph: { title, description, type: 'website', locale: 'es_MX' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#0A0F0D' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${cinzel.variable} ${grotesk.variable}`}>
      <body>
        <GameProvider>{children}</GameProvider>
      </body>
    </html>
  );
}
