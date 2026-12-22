import { useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import type { Action } from '../../engine/types.ts';
import type { GameApi } from '../useGame.ts';
import { useAfterDelay, useIsMobile } from '../hooks.ts';
import { signed } from '../lib.ts';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import { ActionBar } from './ActionBar.tsx';
import { BetControls } from './BetControls.tsx';
import { BankrollColumns } from './Chips.tsx';
import { CountQuiz } from './CountQuiz.tsx';
import { Header } from './Header.tsx';
import { HintBubble } from './HintBubble.tsx';
import { BookIcon, LockIcon } from './Icons.tsx';
import { InsuranceDialog } from './InsuranceDialog.tsx';
import { Notebook } from './Notebook.tsx';
import { Review } from './Review.tsx';
import { Table } from './Table.tsx';

const KEY_ACTIONS: Record<string, Action> = { '1': 'hit', '2': 'stand', '3': 'double', '4': 'split' };

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

export function GameScreen({ api }: { api: GameApi }) {
  const { game, mode, state, advice, stats } = api;
  const learning = mode === 'aprendizaje';
  const { phase } = game;
  const mobile = useIsMobile();
  const quizOpen = state.quiz.open && phase === 'betting';
  const toggleNotebook = () => api.setNotebook(!state.notebookOpen);

  const hintText =
    phase === 'playing'
      ? (advice.action?.explanation ?? null)
      : phase === 'insurance'
        ? (advice.insurance?.explanation ?? null)
        : null;

  // Atajos de teclado.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isTypingTarget(e.target)) return;
      if (state.quiz.open && phase === 'betting') return; // el diálogo maneja su teclado
      const key = e.key.toLowerCase();
      if (KEY_ACTIONS[key]) {
        if (phase === 'playing') {
          e.preventDefault();
          api.play(KEY_ACTIONS[key]);
        }
        return;
      }
      if (key === 'p') {
        if (learning) api.setHint(!state.hintOpen);
        return;
      }
      if (key === 'l') {
        api.setNotebook(!state.notebookOpen);
        return;
      }
      if (key === 'escape' && state.notebookOpen) {
        api.setNotebook(false);
        return;
      }
      if (key === 'enter') {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'BUTTON' || t.tagName === 'A')) return; // activación nativa
        if (phase === 'betting') {
          e.preventDefault();
          api.deal();
        } else if (phase === 'settled' && !api.broke) {
          e.preventDefault();
          api.next();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [api, phase, learning, state.hintOpen, state.notebookOpen, state.quiz.open]);

  const dealerExtra = Math.max(0, game.dealer.cards.length - 2);
  const revealMs = dealerExtra * 420 + 550;
  // El motor liquida al instante; banca y repaso esperan a que se vean las cartas del crupier.
  const revealed = useAfterDelay(phase === 'settled', game.handsPlayed, revealMs);
  const pendingReveal = phase === 'settled' && !revealed;
  const bankroll = pendingReveal
    ? game.bankroll - game.hands.reduce((s, h) => s + h.bet + (h.payout ?? 0), 0)
    : game.bankroll;
  const activeHand = game.hands[0];
  const insuranceCost = activeHand ? activeHand.bet / 2 : 0;

  let status = '';
  if (phase === 'dealer') status = 'Juega el crupier…';
  else if (phase === 'insurance') status = 'El crupier muestra As: decide el seguro.';
  else if (phase === 'playing' && game.hands.length > 1) status = `Juegas la mano ${game.activeHand + 1} de ${game.hands.length}.`;

  const practiceLine = (
    <p className="practice-line">
      Aciertos de cuenta:{' '}
      <strong>
        {stats.countCorrect} de {stats.countAsked}
      </strong>{' '}
      · Libreta abierta: <strong>{stats.notebookOpens} {stats.notebookOpens === 1 ? 'vez' : 'veces'}</strong>
    </p>
  );

  return (
    <div className={`app mode-${mode} phase-${phase}`}>
      <Header
        mode={mode}
        onMode={api.setMode}
        notebookOpen={state.notebookOpen}
        onNotebook={toggleNotebook}
        bankroll={bankroll}
        roundNet={revealed ? game.roundNet : null}
        onResetStats={api.resetStats}
      />

      <main className="stage">
        <Table
          game={game}
          learning={learning}
          betAdvice={advice.bet}
          onSuggestedBet={() => advice.bet && api.placeBet(advice.bet.amount)}
          revealDelay={revealMs / 1000}
        />
          {quizOpen && (
            <CountQuiz
              quiz={state.quiz}
              handNumber={game.handsPlayed + 1}
              onAnswer={api.answerQuiz}
              onSkip={api.skipQuiz}
              onClose={api.closeQuiz}
            />
          )}

        <p className="sr-only" aria-live="polite">
          {status}
        </p>

        <div className="bottom-bar">
          <div className="bank only-desktop">
            <BankrollColumns bankroll={bankroll} />
            <div className="bank__text">
              <span>FICHAS</span>
              <strong><AnimatedNumber value={bankroll} /></strong>
            </div>
          </div>

          <div className="bottom-bar__center">
            {phase === 'betting' &&
              (api.broke ? (
                <div className="broke">
                  <p>Te quedaste sin fichas. No pasa nada: son ficticias.</p>
                  <button type="button" className="btn btn--gold btn--cinzel" onClick={api.resetBankroll}>
                    REINICIAR FICHAS (1,000)
                  </button>
                </div>
              ) : (
                <BetControls
                  pendingBet={game.pendingBet}
                  fresh={state.freshBet}
                  maxBet={api.maxBet}
                  minBet={game.rules.minBet}
                  canDeal={api.canDeal}
                  blocked={quizOpen}
                  onChip={api.addChip}
                  onClear={api.clearBet}
                  onDeal={api.deal}
                  suggestion={learning ? advice.bet : null}
                  onSuggested={() => advice.bet && api.placeBet(advice.bet.amount)}
                />
              ))}
            {(phase === 'playing' || phase === 'dealer') && (
              <ActionBar
                can={api.can}
                onAction={api.play}
                recommendation={advice.action}
                highlight={learning}
              />
            )}
            {phase === 'dealer' && <p className="dealer-note" aria-hidden="true">Juega el crupier…</p>}
            {phase === 'insurance' && (
              <InsuranceDialog
                learning={learning}
                trueCount={game.count.trueCount}
                recommendation={advice.insurance}
                cost={insuranceCost}
                canAfford={game.bankroll >= insuranceCost}
                onAnswer={api.insurance}
              />
            )}
            {revealed && state.review && (
              <Review
                key={state.review.handNumber}
                review={state.review}
                onNext={api.next}
                shuffleNotice={state.review.shuffleNext}
                broke={api.broke}
                onReset={api.resetBankroll}
              />
            )}
          </div>

          <div className="bottom-bar__side">
            {learning ? (
              <HintBubble text={phase === 'settled' ? null : hintText} open={state.hintOpen} onToggle={api.setHint} />
            ) : (
              practiceLine
            )}
          </div>
        </div>


        <AnimatePresence>
          {state.notebookOpen && (
            <Notebook
              key="libreta"
              mobile={mobile}
              game={game}
              mode={mode}
              advice={advice}
              stats={stats}
              onClose={() => api.setNotebook(false)}
              onResetStats={api.resetStats}
            />
          )}
        </AnimatePresence>
      </main>

      <button
        type="button"
        className={`mobile-book only-mobile ${mode === 'practica' && !state.notebookOpen ? 'mobile-book--closed' : ''}`}
        aria-expanded={state.notebookOpen}
        onClick={toggleNotebook}
      >
        {mode === 'practica' && !state.notebookOpen ? <LockIcon /> : <BookIcon size={14} />}
        Libreta
        {learning && (
          <span className="mobile-book__count">
            {signed(game.count.running)} / {signed(game.count.trueCount)}
          </span>
        )}
      </button>
    </div>
  );
}
