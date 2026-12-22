'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Button } from '../components/ui/button.tsx';
import { WarnIcon } from '../ui/components/Icons.tsx';
import { useGameApi } from '../ui/GameProvider.tsx';
import { CountStory } from './CountStory.tsx';
import { Hero } from './Hero.tsx';
import { SmoothScroll } from './SmoothScroll.tsx';

const VALUES = [
  { value: '+1', cards: '2, 3, 4, 5, 6', text: 'Cartas bajas. Cuando salen, el zapato mejora para ti.', tone: 'text-plus' },
  { value: '0', cards: '7, 8, 9', text: 'Neutras. No cambian la cuenta.', tone: 'text-foreground' },
  { value: '−1', cards: '10, J, Q, K, A', text: 'Cartas altas. Cuando salen, el zapato empeora para ti.', tone: 'text-minus' },
];

const REASONS = [
  ['Más blackjacks', 'Salen igual para ti y para el crupier, pero el tuyo paga 3 a 2 y el suyo solo te cuesta la apuesta.'],
  ['El crupier se pasa más', 'Está obligado a pedir con 12 a 16. Tú puedes plantarte.'],
  ['Doblar rinde más', 'Con 10 u 11 sube la probabilidad de recibir una carta alta.'],
  ['El seguro deja de ser mala idea', 'Con cuenta real +3 o más hay suficientes dieces para que valga la pena.'],
];

const BETS = [
  ['+1 o menos', '1', '10'],
  ['+2', '2', '20'],
  ['+3', '4', '40'],
  ['+4 o más', '8', '80'],
];

function Block({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto w-full max-w-5xl scroll-mt-16 px-5 py-16 sm:py-24">
      <h2 className="mb-8 max-w-2xl font-serif text-3xl font-bold text-balance text-gold-hi sm:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

export function Landing() {
  const { setMode } = useGameApi();
  return (
    <>
      <SmoothScroll />
      <header className="sticky top-0 z-30 flex h-16 items-center gap-5 bg-background/90 px-5 backdrop-blur sm:px-7">
        <span className="brand">HI-LO</span>
        <a href="#como-funciona" className="ml-auto hidden text-sm sm:block">
          Cómo funciona
        </a>
        <Button asChild className="ml-auto sm:ml-0">
          <Link href="/jugar/">Jugar</Link>
        </Button>
      </header>

      <main>
        <Hero />

        <Block id="como-funciona" title="Cada carta vale +1, 0 o −1">
          <dl className="divide-y divide-border border-y border-border">
            {VALUES.map((v, i) => (
              <motion.div
                key={v.value}
                className="grid grid-cols-[5rem_1fr] items-center gap-x-5 py-6 sm:grid-cols-[8rem_14rem_1fr]"
                initial={{ x: -32 }}
                whileInView={{ x: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ type: 'spring', stiffness: 160, damping: 22, delay: i * 0.08 }}
              >
                <dt className={`row-span-2 font-num text-5xl font-bold sm:row-span-1 sm:text-6xl ${v.tone}`}>{v.value}</dt>
                <dd className="font-num text-xl font-bold">{v.cards}</dd>
                <dd className="text-soft">{v.text}</dd>
              </motion.div>
            ))}
          </dl>
        </Block>

        <CountStory />

        <Block title="Por qué te convienen las cartas altas">
          <dl className="grid gap-x-14 gap-y-9 sm:grid-cols-2">
            {REASONS.map(([t, d]) => (
              <div key={t}>
                <dt className="text-lg font-semibold">{t}</dt>
                <dd className="mt-1.5 text-soft">{d}</dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block title="Cuánto apostar">
          <div className="grid items-start gap-10 md:grid-cols-[1fr_1.3fr]">
            <p className="text-lg text-soft">
              La mínima casi siempre. Solo subes cuando la cuenta real dice que lo que queda en el zapato te favorece.
            </p>
            <table className="w-full text-left tabular-nums">
              <thead className="text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className="pb-3 font-medium">Cuenta real</th>
                  <th scope="col" className="pb-3 text-right font-medium">Unidades</th>
                  <th scope="col" className="pb-3 text-right font-medium">Fichas</th>
                </tr>
              </thead>
              <tbody>
                {BETS.map(([tc, units, chips]) => (
                  <tr key={tc} className="border-t border-border">
                    <td className="py-3.5">{tc}</td>
                    <td className="py-3.5 text-right font-num font-bold">{units}</td>
                    <td className="py-3.5 text-right font-num font-bold text-gold-hi">{chips}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Block>

        <Block title="Dos formas de entrenar">
          <div className="grid gap-10 sm:grid-cols-2 sm:gap-14">
            <div className="flex flex-col items-start gap-4">
              <h3 className="text-xl font-semibold">Aprendizaje</h3>
              <p className="text-soft">
                Cada carta muestra su valor, la libreta lleva la cuenta y el botón recomendado se ilumina. Un punto naranja
                avisa cuando la cuenta cambió la jugada.
              </p>
              <Button asChild size="lg" className="mt-auto">
                <Link href="/jugar/" onClick={() => setMode('aprendizaje')}>Empezar a aprender</Link>
              </Button>
            </div>
            <div className="flex flex-col items-start gap-4">
              <h3 className="text-xl font-semibold">Práctica</h3>
              <p className="text-soft">
                Sin ayudas: la libreta está cerrada y cada pocas manos el crupier te pregunta la cuenta corrida. Abrir la
                libreta queda registrado.
              </p>
              <Button asChild size="lg" variant="outline" className="mt-auto">
                <Link href="/jugar/" onClick={() => setMode('practica')}>Ponerme a prueba</Link>
              </Button>
            </div>
          </div>
          <p className="mt-10 text-sm text-muted-foreground">
            Con teclado: 1 pedir, 2 plantarse, 3 doblar, 4 dividir, P pista, L libreta, Enter repartir o siguiente mano.
          </p>
        </Block>

        <aside aria-label="Aviso" className="mx-auto mb-20 flex max-w-5xl gap-4 px-5">
          <WarnIcon />
          <div>
            <strong className="text-lg text-minus">La ventaja real es pequeña y la varianza, alta</strong>
            <p className="mt-2 max-w-3xl text-soft">
              Incluso contando bien, la ventaja sobre la casa es de pocas décimas de punto porcentual, y solo en algunos
              momentos del zapato. Puedes acumular pérdidas durante cientos de manos. Esto es para aprender: fichas
              ficticias, sin dinero real, sin pagos y sin cuentas.
            </p>
          </div>
        </aside>
      </main>
    </>
  );
}
