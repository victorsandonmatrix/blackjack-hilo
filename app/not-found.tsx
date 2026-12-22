import Link from 'next/link';
import { Button } from '../src/components/ui/button.tsx';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="flex flex-col items-center gap-5">
        <h1 className="font-serif text-3xl text-gold">Esta carta no está en el zapato</h1>
        <p className="text-soft">La página que buscas no existe.</p>
        <Button asChild>
          <Link href="/">Volver al inicio</Link>
        </Button>
      </div>
    </main>
  );
}
