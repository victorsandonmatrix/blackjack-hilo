export type Mode = 'aprendizaje' | 'practica';

export interface SessionStats {
  hands: number;
  decisions: number;
  decisionsCorrect: number;
  bets: number;
  betsCorrect: number;
  net: number;
  countAsked: number;
  countCorrect: number;
  notebookOpens: number;
}

export const EMPTY_STATS: SessionStats = {
  hands: 0,
  decisions: 0,
  decisionsCorrect: 0,
  bets: 0,
  betsCorrect: 0,
  net: 0,
  countAsked: 0,
  countCorrect: 0,
  notebookOpens: 0,
};

export interface Persisted {
  bankroll?: number;
  stats?: SessionStats;
  mode?: Mode;
}

const KEY = 'hilo-trainer:v1';

export function loadPersisted(): Persisted {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return {};
    const data = JSON.parse(raw) as Persisted;
    const out: Persisted = {};
    if (typeof data.bankroll === 'number' && Number.isFinite(data.bankroll) && data.bankroll >= 0) {
      out.bankroll = data.bankroll;
    }
    if (data.stats && typeof data.stats === 'object') {
      out.stats = { ...EMPTY_STATS, ...data.stats };
    }
    if (data.mode === 'aprendizaje' || data.mode === 'practica') out.mode = data.mode;
    return out;
  } catch {
    return {};
  }
}

export function savePersisted(data: Persisted): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(data));
  } catch {
    // almacenamiento no disponible (modo privado, cuota): se ignora
  }
}

export function pct(ok: number, total: number): string {
  if (total === 0) return '—';
  return `${Math.round((ok / total) * 100)}%`;
}
