import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { money } from '../lib.ts';

/** Cantidad de fichas que cuenta hacia arriba o abajo hasta su nuevo valor. */
export function AnimatedNumber({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    if (current.current === value) return;
    const controls = animate(current.current, value, {
      duration: reduce ? 0 : 0.6,
      ease: 'easeOut',
      onUpdate: (v) => {
        current.current = v;
        setShown(Math.round(v));
      },
      onComplete: () => {
        current.current = value;
        setShown(value);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);

  return <>{money(shown)}</>;
}
