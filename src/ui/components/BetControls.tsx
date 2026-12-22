import type { BetRecommendation } from '../../engine/types.ts';
import { CHIP_VALUES } from '../lib.ts';
import { ChipButton } from './Chips.tsx';

interface Props {
  pendingBet: number;
  fresh: boolean;
  maxBet: number;
  minBet: number;
  canDeal: boolean;
  blocked: boolean;
  onChip: (v: number) => void;
  onClear: () => void;
  onDeal: () => void;
  suggestion: BetRecommendation | null;
  onSuggested: () => void;
}

export function BetControls({
  pendingBet,
  fresh,
  maxBet,
  minBet,
  canDeal,
  blocked,
  onChip,
  onClear,
  onDeal,
  suggestion,
  onSuggested,
}: Props) {
  return (
    <div className="bet-controls" role="group" aria-label="Apuesta">
      <div className="chip-row">
        {CHIP_VALUES.map((v) => (
          <ChipButton key={v} value={v} onClick={() => onChip(v)} disabled={blocked || (fresh ? v : pendingBet + v) > maxBet} />
        ))}
      </div>
      <div className="bet-buttons">
        <button type="button" className="btn btn--ghost" onClick={onClear} disabled={blocked || pendingBet <= minBet}>
          Retirar
        </button>
        {suggestion && (
          <button
            type="button"
            className="btn btn--suggest only-desktop"
            onClick={onSuggested}
            disabled={blocked}
            title={suggestion.explanation}
          >
            Sugerida: {suggestion.units}u · {suggestion.amount}
          </button>
        )}
        <button type="button" className="btn btn--gold" onClick={onDeal} disabled={!canDeal} aria-keyshortcuts="Enter">
          REPARTIR
        </button>
      </div>
      <p className="bet-note">
        Apuesta {pendingBet} · mínimo {minBet}, máximo {maxBet}
      </p>
    </div>
  );
}
