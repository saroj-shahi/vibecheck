import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';

export type GlassVariant = 'panel' | 'card' | 'pill' | 'popover';

export type GlassSurfaceProps<T extends ElementType = 'div'> = {
  as?: T;
  variant?: GlassVariant;
  interactive?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'variant' | 'interactive' | 'className' | 'children'>;

export function GlassSurface<T extends ElementType = 'div'>({
  as,
  variant = 'card',
  interactive = false,
  className = '',
  children,
  ...rest
}: GlassSurfaceProps<T>) {
  const Component = (as ?? 'div') as ElementType;
  const classes = [
    'liquid-glass',
    `liquid-glass--${variant}`,
    interactive ? 'liquid-glass-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}

export default GlassSurface;
