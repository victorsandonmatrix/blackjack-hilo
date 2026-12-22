import type { ComponentProps } from 'react';
import { ToggleGroup as T } from 'radix-ui';
import { cn } from '../../lib/utils.ts';

export function ToggleGroup({ className, ...props }: ComponentProps<typeof T.Root>) {
  return <T.Root className={cn('flex gap-0.5', className)} {...props} />;
}

export function ToggleGroupItem({ className, ...props }: ComponentProps<typeof T.Item>) {
  return (
    <T.Item
      className={cn(
        'min-h-9 rounded-full px-3 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground data-[state=on]:bg-[#1a2420] data-[state=on]:text-foreground',
        className,
      )}
      {...props}
    />
  );
}
