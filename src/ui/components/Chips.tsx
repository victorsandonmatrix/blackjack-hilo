import type { CSSProperties } from 'react';
import { motion } from 'motion/react';
import { CHIP_COLORS, chipBreakdown, money } from '../lib.ts';
import type { ChipValue } from '../lib.ts';

/** Pila de fichas vista de lado sobre el círculo de apuesta. */
export function ChipStack({ amount, showLabel = true }: { amount: number; showLabel?: boolean }) {
  if (amount <= 0) return null;
  const chips = chipBreakdown(amount).slice(0, 7).reverse(); // abajo → arriba
  const top = chips[chips.length - 1];
  const below = chips.slice(0, -1);
  return (
    <div className="chip-stack" aria-hidden="true">
      {below.map((v, i) => (
        <div key={i} className="chip-stack__layer" style={{ background: CHIP_COLORS[v].bg }} />
      ))}
      <motion.div
        key={amount}
        className="chip-stack__top"
        style={{ background: CHIP_COLORS[top].bg }}
        initial={{ y: -26, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      >
        {showLabel ? money(amount) : ''}
      </motion.div>
    </div>
  );
}

export function ChipButton({
  value,
  onClick,
  disabled,
}: {
  value: ChipValue;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <motion.button
      type="button"
      className="chip-btn"
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.92 }}
      style={{ '--chip': CHIP_COLORS[value].bg } as CSSProperties}
      aria-label={`Ficha de ${value}`}
      onClick={onClick}
      disabled={disabled}
    >
      {value}
    </motion.button>
  );
}

/** Columnas decorativas de fichas junto al contador de banca. */
export function BankrollColumns({ bankroll }: { bankroll: number }) {
  const values: ChipValue[] = [500, 100, 25, 10];
  const counts = new Map<ChipValue, number>();
  for (const v of chipBreakdown(bankroll)) counts.set(v, (counts.get(v) ?? 0) + 1);
  return (
    <div className="bank-cols" aria-hidden="true">
      {values.map((v) => {
        const n = counts.get(v) ?? 0;
        const h = n === 0 ? 4 : Math.min(36, 10 + n * 6);
        return (
          <div
            key={v}
            className="bank-cols__col"
            style={{
              height: h,
              background: `repeating-linear-gradient(0deg, ${CHIP_COLORS[v].bg} 0 5px, ${CHIP_COLORS[v].dark} 5px 6px)`,
            }}
          />
        );
      })}
    </div>
  );
}
