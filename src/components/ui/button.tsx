import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '../../lib/utils.ts';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold no-underline transition-colors disabled:opacity-45 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-[#e6c46f] hover:text-primary-foreground',
        outline: 'border border-border bg-transparent text-foreground hover:bg-secondary hover:text-foreground',
      },
      size: { default: 'min-h-11 px-5 text-sm', lg: 'min-h-13 px-7 text-base' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type Props = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild, type, ...props }: Props) {
  const cls = cn(buttonVariants({ variant, size }), className);
  if (asChild) return <Slot.Root className={cls} {...props} />;
  return <button type={type ?? 'button'} className={cls} {...props} />;
}
