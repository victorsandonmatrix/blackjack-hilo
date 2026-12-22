import { useEffect, useState, useSyncExternalStore } from 'react';

/** Mismo corte que `@media (max-width: 640px)` en index.css. */
const MOBILE = '(max-width: 640px)';

function subscribe(cb: () => void) {
  const mq = window.matchMedia(MOBILE);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(MOBILE).matches, () => false);
}

/** `true` cuando pasaron `delayMs` desde que `active` se activó para esta `key`. */
export function useAfterDelay(active: boolean, key: number, delayMs: number): boolean {
  const [doneKey, setDoneKey] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => setDoneKey(key), delayMs);
    return () => window.clearTimeout(t);
  }, [active, key, delayMs]);
  return active && doneKey === key;
}
