import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

const CARDS = 16;

/** Mezcla americana al salir la carta de corte: dos mitades se entrelazan y vuelven al zapato. */
export function ShuffleOverlay() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const cards = gsap.utils.toArray<HTMLElement>('.shuffle__card');
      const label = '.shuffle__label';
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const side = (i: number) => (i % 2 === 0 ? -1 : 1);
        gsap
          .timeline({ defaults: { ease: 'power2.inOut' } })
          .set(cards, { autoAlpha: 1, x: 0, y: (i) => -i * 1.5, rotate: 0 })
          .from(label, { autoAlpha: 0, y: 8, duration: 0.25 })
          .to(cards, { x: (i) => side(i) * 74, rotate: (i) => side(i) * 7, duration: 0.35 }, 0.1)
          .to(cards, { x: 0, rotate: 0, duration: 0.22, stagger: 0.035, ease: 'power3.in' })
          .to(cards, { scaleX: 1.04, duration: 0.08, yoyo: true, repeat: 1 })
          .to(cards, { x: 330, y: -150, scale: 0.4, autoAlpha: 0, duration: 0.4, stagger: 0.012 })
          .to(label, { autoAlpha: 0, duration: 0.3 }, '+=0.5');
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.to(label, { autoAlpha: 0, duration: 0.01, delay: 2.5 });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="shuffle">
      {Array.from({ length: CARDS }, (_, i) => (
        <div key={i} className="shuffle__card card__reverse" aria-hidden="true" />
      ))}
      <p className="shuffle__label" role="status">
        Zapato nuevo: la cuenta vuelve a 0
      </p>
    </div>
  );
}
