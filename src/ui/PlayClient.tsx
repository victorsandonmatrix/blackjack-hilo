'use client';

import dynamic from 'next/dynamic';
import { useGameApi } from './GameProvider.tsx';

// El zapato es aleatorio y la banca sale de localStorage: la mesa solo se pinta en el navegador.
const GameScreen = dynamic(() => import('./components/GameScreen.tsx').then((m) => m.GameScreen), {
  ssr: false,
  loading: () => (
    <p className="grid min-h-dvh place-items-center text-muted-foreground" role="status">
      Preparando la mesa…
    </p>
  ),
});

export function PlayClient() {
  return <GameScreen api={useGameApi()} />;
}
