'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '../components/ui/button.tsx';
import { CardFace } from '../ui/components/CardView.tsx';
import { signed } from '../ui/lib.ts';
import { HERO_CARDS, runningAfter } from './cards.ts';
import { SceneBoundary } from './SceneBoundary.tsx';

const HeroScene = dynamic(() => import('./HeroScene.tsx'), { ssr: false });
const NONE = HERO_CARDS.map(() => false);
const OPENING = [0, 2]; // cartas que se voltean solas al entrar

function CssFan({ flipped }: { flipped: boolean[] }) {
  return (
    <div className="flex size-full items-center justify-center" aria-hidden="true">
      {HERO_CARDS.map((c, i) => (
        <div key={c.id} className="card -mx-4" style={{ rotate: `${(i - 3) * 6}deg`, translate: `0 ${Math.abs(i - 3) * 8}px` }}>
          <div className="card__flip" style={{ transform: flipped[i] ? undefined : 'rotateY(180deg)' }}>
            <CardFace card={c} />
            <div className="card__reverse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Hero() {
  const still = useReducedMotion() ?? false;
  const [flipped, setFlipped] = useState(NONE);
  const running = runningAfter(HERO_CARDS.filter((_, i) => flipped[i]));
  const allUp = flipped.every(Boolean);

  const flip = useCallback((i: number) => setFlipped((f) => f.map((v, j) => (j === i ? true : v))), []);

  useEffect(() => {
    const timers = OPENING.map((i, n) => window.setTimeout(() => flip(i), 1500 + n * 500));
    return () => timers.forEach(clearTimeout);
  }, [flip]);

  const flipNext = () => (allUp ? setFlipped(NONE) : flip(flipped.indexOf(false)));

  return (
    <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,var(--felt)_0%,var(--felt-dark)_48%,var(--bg)_82%)]">
      <div className="mx-auto flex min-h-[calc(100dvh-64px)] max-w-6xl flex-col items-center px-5 pt-8 pb-10 text-center">
        <h1 className="max-w-3xl font-serif text-4xl leading-tight font-bold text-balance text-gold-hi sm:text-6xl">
          Aprende a contar cartas jugando
        </h1>
        <p className="mt-5 max-w-xl text-lg text-pretty text-soft">
          Sumas 1, restas 1 y sabes cuándo el zapato está a tu favor. Practica Hi‑Lo en una mesa de blackjack con fichas
          ficticias.
        </p>

        <div className="h-[clamp(13rem,38dvh,24rem)] w-full">
          <SceneBoundary fallback={<CssFan flipped={flipped} />}>
            <HeroScene cards={HERO_CARDS} flipped={flipped} still={still} onFlip={flip} />
          </SceneBoundary>
        </div>

        <div className="flex items-center gap-4">
          <p className="text-left text-sm text-soft" aria-live="polite">
            Cuenta corrida{' '}
            <motion.strong
              key={running}
              className="ml-1 inline-block min-w-10 font-num text-2xl text-foreground"
              initial={{ scale: 1.5, color: '#f1ddb0' }}
              animate={{ scale: 1, color: '#e8edea' }}
            >
              {signed(running)}
            </motion.strong>
          </p>
          <Button variant="outline" onClick={flipNext}>
            {allUp ? 'Volver a empezar' : 'Voltear otra carta'}
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/jugar/">Sentarse a la mesa</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href="#como-funciona">Cómo funciona</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
