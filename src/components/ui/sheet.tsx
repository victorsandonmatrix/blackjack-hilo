import type { ComponentProps } from 'react';
import { Dialog as D } from 'radix-ui';
import { cn } from '../../lib/utils.ts';

export const Sheet = D.Root;
export const SheetTitle = D.Title;

/** Hoja inferior (móvil). */
export function SheetContent({ className, children, ...props }: ComponentProps<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Overlay className="ui-overlay fixed inset-0 z-50 bg-black/55" />
      <D.Content className={cn('ui-sheet fixed inset-x-0 bottom-0 z-60 max-h-[80dvh] overflow-auto', className)} {...props}>
        {children}
      </D.Content>
    </D.Portal>
  );
}
