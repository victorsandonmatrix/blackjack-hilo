import Link from 'next/link';
import type { Mode } from '../storage.ts';
import { money, signedMoney } from '../lib.ts';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '../../components/ui/popover.tsx';
import { ToggleGroup, ToggleGroupItem } from '../../components/ui/toggle-group.tsx';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import { BookIcon, LockIcon, MenuIcon } from './Icons.tsx';

const RULES = [
  '6 mazos, baraja al 75%',
  'El crupier se planta con 17 suave',
  'Blackjack paga 3 a 2 · seguro 2 a 1',
  'Doblar con dos cartas, también tras dividir',
  'Dividir hasta 4 manos · sin rendición',
  'Apuestas de 10 a 500',
];

interface Props {
  mode: Mode;
  onMode: (m: Mode) => void;
  notebookOpen: boolean;
  onNotebook: () => void;
  bankroll: number;
  roundNet: number | null;
  onResetStats: () => void;
}

function ModeToggle({ mode, onMode }: { mode: Mode; onMode: (m: Mode) => void }) {
  return (
    <ToggleGroup type="single" value={mode} onValueChange={(v) => v && onMode(v as Mode)} aria-label="Modo">
      <ToggleGroupItem value="aprendizaje">Aprendizaje</ToggleGroupItem>
      <ToggleGroupItem value="practica">Práctica</ToggleGroupItem>
    </ToggleGroup>
  );
}

function Rules() {
  return (
    <>
      <strong className="text-foreground">Reglas de la mesa</strong>
      <ul className="mt-2 flex flex-col gap-1 text-[13px]">
        {RULES.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </>
  );
}

export function Header({ mode, onMode, notebookOpen, onNotebook, bankroll, roundNet, onResetStats }: Props) {
  const practiceClosed = mode === 'practica' && !notebookOpen;

  return (
    <header className="app-header">
      <h1 className="brand">
        <Link href="/" aria-label="Hi-Lo, ir al inicio">
          HI-LO
        </Link>
      </h1>

      <div className="only-desktop header-desktop">
        <ModeToggle mode={mode} onMode={onMode} />
        <div className="spacer" />
        <Link href="/#como-funciona" className="header-link">
          Cómo funciona
        </Link>
        <Popover>
          <PopoverTrigger className="rules-btn" aria-label="Reglas de la mesa">
            i
          </PopoverTrigger>
          <PopoverContent>
            <Rules />
          </PopoverContent>
        </Popover>
        <button
          type="button"
          className={`book-btn ${practiceClosed ? 'book-btn--closed' : ''}`}
          aria-expanded={notebookOpen}
          aria-keyshortcuts="L"
          onClick={onNotebook}
        >
          {practiceClosed ? <LockIcon /> : <BookIcon />}
          {practiceClosed ? 'Libreta cerrada · L' : 'Libreta'}
        </button>
      </div>

      <div className="only-mobile header-mobile">
        {roundNet !== null && roundNet !== 0 && (
          <span className={`header-delta ${roundNet < 0 ? 'neg' : 'pos'}`}>{signedMoney(roundNet)}</span>
        )}
        <span className="header-bank" role="img" aria-label={`Fichas: ${money(bankroll)}`}>
          <AnimatedNumber value={bankroll} />
        </span>
        <Popover>
          <PopoverTrigger className="icon-btn" aria-label="Menú">
            <MenuIcon />
          </PopoverTrigger>
          <PopoverContent className="flex flex-col gap-4">
            <ModeToggle mode={mode} onMode={onMode} />
            <Link href="/#como-funciona">Cómo funciona</Link>
            <div>
              <Rules />
            </div>
            <PopoverClose className="link-btn min-h-8" onClick={onResetStats}>
              Reiniciar estadísticas
            </PopoverClose>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}
