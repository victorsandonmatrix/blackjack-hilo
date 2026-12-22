'use client';

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { computeTrueCount } from '../engine/count.ts';
import { hiLoValue } from '../engine/cards.ts';
import { CardFace } from '../ui/components/CardView.tsx';
import { signed } from '../ui/lib.ts';
import { STORY_CARDS, STORY_DECKS, runningAfter } from './cards.ts';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const N = STORY_CARDS.length;
const FINAL = runningAfter(STORY_CARDS);

/** Sección fijada: cada tramo de scroll reparte una carta y mueve la cuenta. */
export function CountStory() {
  const root = useRef<HTMLElement>(null);
  // Sin JS o con movimiento reducido se ve el final completo.
  const [step, setStep] = useState(N + 1);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        setStep(0);
        const tl = gsap.timeline({
          defaults: { ease: 'power2.out', duration: 1 },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: () => `+=${window.innerHeight * 2.4}`,
            pin: true,
            scrub: 0.4,
            invalidateOnRefresh: true,
            onUpdate: (self) => setStep(Math.min(N + 1, Math.floor(self.progress * (N + 2)))),
          },
        });
        gsap.utils.toArray<HTMLElement>('.story-card').forEach((el, i) => {
          tl.from(el, { x: 220, y: -180, rotate: 35, autoAlpha: 0 }, i);
        });
        tl.from('.story-true', { y: 40, autoAlpha: 0 }, N).to({}, { duration: 1 });
        return () => setStep(N + 1);
      });
    },
    { scope: root },
  );

  const shown = Math.min(step, N);
  const running = runningAfter(STORY_CARDS.slice(0, shown));
  const last = shown > 0 ? hiLoValue(STORY_CARDS[shown - 1]) : null;

  return (
    <section ref={root} className="flex min-h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-felt-dark px-5 py-10">
      <div className="max-w-2xl text-center">
        <h2 className="font-serif text-3xl font-bold text-gold-hi sm:text-4xl">Lleva una sola cifra en la cabeza</h2>
        <p className="mt-3 text-soft">
          La cuenta corrida suma todas las cartas vistas desde el último barajado. La oculta del crupier cuenta cuando se
          voltea.
        </p>
      </div>

      <ol className="grid grid-cols-4 gap-x-3 gap-y-7 md:grid-cols-8" aria-label="Ejemplo de ocho cartas">
        {STORY_CARDS.map((c, i) => {
          const v = hiLoValue(c);
          return (
            <li key={c.id} className="story-card flex flex-col items-center gap-2">
              <div className="card story-card__face">
                <CardFace card={c} />
              </div>
              <span className="sr-only">
                {c.rank} {c.suit}
              </span>
              <span className={`font-num font-bold ${v > 0 ? 'text-plus' : v < 0 ? 'text-minus' : 'text-soft'} ${i < shown ? '' : 'opacity-0'}`}>
                {signed(v)}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-center">
        <p>
          <span className="block text-sm text-soft">Cuenta corrida</span>
          <strong
            className={`block font-num text-6xl tabular-nums ${last === null || last === 0 ? 'text-foreground' : last > 0 ? 'text-plus' : 'text-minus'}`}
          >
            {signed(running)}
          </strong>
        </p>
        <p className="story-true max-w-xs text-left text-soft">
          Quedan {STORY_DECKS} mazos: {signed(FINAL)} ÷ {STORY_DECKS} ={' '}
          <strong className="font-num text-xl text-gold-hi">{signed(computeTrueCount(FINAL, STORY_DECKS))}</strong>. Esa es
          la <strong className="text-foreground">cuenta real</strong>, la que decide cuánto apostar. Con pocas cartas por
          salir, cada punto pesa más.
        </p>
      </div>
    </section>
  );
}
