import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '../../lib/utils';

const BUTTON_CORNER_RADIUS = 4;

const buttonVariants = cva(
  'portfolio-button',
  {
    variants: {
      variant: {
        default: 'portfolio-button--primary',
        outline: 'portfolio-button--outline',
        subtle: 'portfolio-button--subtle',
        'project-primary': 'portfolio-button--project-primary',
        unstyled: '',
      },
      size: {
        default: '',
        small: 'portfolio-button--small',
        project: 'portfolio-button--project',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  type,
  style,
  ...props
}: ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      className={variant === 'unstyled' ? className : cn(buttonVariants({ variant, size, className }))}
      type={asChild ? type : type ?? 'button'}
      style={variant === 'unstyled' ? style : { borderRadius: BUTTON_CORNER_RADIUS, ...style }}
      {...props}
    />
  );
}

export { Button, BUTTON_CORNER_RADIUS };
