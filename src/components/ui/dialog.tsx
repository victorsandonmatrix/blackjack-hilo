import type { ComponentProps } from 'react';
import { Dialog as D } from 'radix-ui';
import { cn } from '../../lib/utils.ts';

export const Dialog = D.Root;
export const DialogTitle = D.Title;
export const DialogDescription = D.Description;

export function DialogContent({ className, children, ...props }: ComponentProps<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Overlay className="ui-overlay fixed inset-0 z-50 bg-black/45" />
      <D.Content className={cn('z-60', className)} {...props}>
        {children}
      </D.Content>
    </D.Portal>
  );
}
