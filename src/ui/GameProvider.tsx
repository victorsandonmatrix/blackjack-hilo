'use client';

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { useGame } from './useGame.ts';
import type { GameApi } from './useGame.ts';

const GameContext = createContext<GameApi | null>(null);

/** Vive en el layout: la partida sigue intacta al ir a la portada y volver. */
export function GameProvider({ children }: { children: ReactNode }) {
  const api = useGame();
  return (
    <GameContext value={api}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </GameContext>
  );
}

export function useGameApi(): GameApi {
  const api = useContext(GameContext);
  if (!api) throw new Error('useGameApi necesita <GameProvider>');
  return api;
}
