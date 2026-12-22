import { motion } from 'motion/react';
import { BulbIcon } from './Icons.tsx';

interface Props {
  text: string | null;
  open: boolean;
  onToggle: (open: boolean) => void;
}

export function HintBubble({ text, open, onToggle }: Props) {
  if (!text) return <div className="hint" />;
  return (
    <div className="hint">
      {open ? (
        <motion.p
          key={text}
          className="hint__text"
          id="hint-text"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {text}{' '}
          <button type="button" className="hint__hide" onClick={() => onToggle(false)}>
            ocultar
          </button>
        </motion.p>
      ) : (
        <button type="button" className="hint__btn" onClick={() => onToggle(true)} aria-keyshortcuts="P">
          <BulbIcon />
          ¿Por qué? <span className="kbd">P</span>
        </button>
      )}
    </div>
  );
}
