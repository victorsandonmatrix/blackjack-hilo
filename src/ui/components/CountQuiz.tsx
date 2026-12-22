import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog.tsx';
import type { QuizState } from '../useGame.ts';
import { signed } from '../lib.ts';

interface Props {
  quiz: QuizState;
  handNumber: number;
  onAnswer: (v: number) => void;
  onSkip: () => void;
  onClose: () => void;
}

function parseCount(text: string): number | null {
  const clean = text.replace(/\s/g, '').replace('−', '-');
  if (!/^[+-]?\d+$/.test(clean)) return null;
  return Number(clean);
}

export function CountQuiz({ quiz, handNumber, onAnswer, onSkip, onClose }: Props) {
  const [text, setText] = useState('0');
  const inputRef = useRef<HTMLInputElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const value = parseCount(text);

  useEffect(() => {
    if (quiz.feedback) continueRef.current?.focus();
    else inputRef.current?.focus();
  }, [quiz.feedback]);

  const step = (d: number) => setText(signed((value ?? 0) + d).replace('−', '-'));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (quiz.feedback) {
      onClose();
      return;
    }
    if (value !== null) onAnswer(value);
  };

  const fb = quiz.feedback;
  return (
    <Dialog open onOpenChange={(open) => !open && (fb ? onClose() : onSkip())}>
      <DialogContent
        className="paper-dialog paper-dialog--modal"
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.select();
        }}
        onInteractOutside={(e) => e.preventDefault()}
      >
      <form onSubmit={submit} className="paper-dialog__form">
        <div className="paper-dialog__eyebrow">
          <span>EL CRUPIER PREGUNTA</span>
          <span>MANO {handNumber}</span>
        </div>
        <DialogTitle>¿Cómo va la cuenta?</DialogTitle>
        {!fb ? (
          <>
            <div className="stepper">
              <button type="button" aria-label="Restar 1" onClick={() => step(-1)}>
                −
              </button>
              <label htmlFor="rc" className="sr-only">
                Cuenta corrida
              </label>
              <input
                id="rc"
                ref={inputRef}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={text}
                aria-invalid={value === null}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    step(1);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    step(-1);
                  }
                }}
              />
              <button type="button" aria-label="Sumar 1" onClick={() => step(1)}>
                +
              </button>
            </div>
            <div className="paper-dialog__buttons">
              <button type="submit" className="paper-btn paper-btn--primary" disabled={value === null}>
                Responder
              </button>
              <button type="button" className="paper-btn" onClick={onSkip}>
                Paso
              </button>
            </div>
            <span className="paper-dialog__note">Cuenta corrida, desde el último barajado.</span>
          </>
        ) : (
          <>
            <p className={`quiz-feedback ${fb.correct ? 'ok' : 'bad'}`} role="status" aria-live="assertive">
              {fb.correct ? '¡Exacto! ' : 'No exactamente. '}
              La cuenta corrida es <strong>{signed(fb.actual)}</strong>
              {fb.correct ? '.' : ` (dijiste ${signed(fb.answer)}).`}
            </p>
            <div className="paper-dialog__buttons">
              <button type="submit" ref={continueRef} className="paper-btn paper-btn--primary">
                Seguir
              </button>
            </div>
          </>
        )}
      </form>
      </DialogContent>
    </Dialog>
  );
}
