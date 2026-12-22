import type { ComponentProps } from 'react';
import { Popover as P } from 'radix-ui';
import { cn } from '../../lib/utils.ts';

export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverClose = P.Close;

export function PopoverContent({ className, align = 'end', sideOffset = 8, ...props }: ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn(
          'ui-pop z-50 w-72 rounded-xl border border-border bg-popover p-4 text-sm text-popover-foreground shadow-2xl outline-none',
          className,
        )}
        {...props}
      />
    </P.Portal>
  );
}
