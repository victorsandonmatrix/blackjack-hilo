import { motion } from 'motion/react';
import type { Action, Recommendation } from '../../engine/types.ts';
import { ACTION_LABEL } from '../lib.ts';

const ORDER: Action[] = ['hit', 'stand', 'double', 'split'];

interface Props {
  can: Record<Action, boolean>;
  onAction: (a: Action) => void;
  recommendation: Recommendation | null;
  highlight: boolean;
}

export function ActionBar({ can, onAction, recommendation, highlight }: Props) {
  return (
    <div role="toolbar" aria-label="Acciones" className="actions">
      {ORDER.map((a, i) => {
        const rec = highlight && recommendation?.action === a && can[a];
        const deviation = rec && recommendation?.deviation;
        return (
          <motion.button
            key={a}
            type="button"
            className={`action-btn ${rec ? 'action-btn--rec' : ''}`}
            disabled={!can[a]}
            whileTap={{ scale: 0.95 }}
            onClick={() => onAction(a)}
            aria-keyshortcuts={String(i + 1)}
            aria-describedby={rec ? 'hint-text' : undefined}
          >
            {ACTION_LABEL[a]}
            <span className="action-btn__key" aria-hidden="true">
              {i + 1}
            </span>
            {deviation && (
              <span className="dev-dot" title="La cuenta cambió esta jugada">
                <span className="sr-only">La cuenta cambió esta jugada</span>
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
