import type { HTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';

// The only surface level. Inside a card, separate parts with dividers (CardSection),
// never with another card.

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'div' | 'aside';
  children: ReactNode;
}

export function Card({ as: Tag = 'section', className, children, ...rest }: CardProps) {
  return (
    <Tag
      className={clsx('min-w-0 rounded-[var(--radius-card)] border border-border bg-surface', className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

interface CardHeaderProps {
  title: ReactNode;
  /** One short line; leave out what the title already says. */
  description?: ReactNode;
  actions?: ReactNode;
  /** Pass it and point the card's aria-labelledby at it. */
  titleId?: string;
  headingLevel?: 2 | 3;
}

export function CardHeader({ title, description, actions, titleId, headingLevel = 2 }: CardHeaderProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <Heading id={titleId} className="text-base font-semibold text-text">{title}</Heading>
        {description && <p className="mt-0.5 text-sm text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

export function CardSection({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx('border-t border-border px-4 py-4 first:border-t-0 sm:px-5', className)}>{children}</div>;
}
