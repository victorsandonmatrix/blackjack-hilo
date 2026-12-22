import type { Metadata } from 'next';
import { PlayClient } from '../../src/ui/PlayClient.tsx';

export const metadata: Metadata = { title: 'Mesa' };

export default function Page() {
  return <PlayClient />;
}
