import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import clsx from 'clsx';

// Page templates shared by every module: list, detail, settings and dashboard pages all
// start with a Page and a PageHeader, so every screen is laid out the same way.

interface PageProps {
  children: ReactNode;
  /** `narrow` for forms and settings, `full` for wide boards. */
  width?: 'default' | 'narrow' | 'full';
  className?: string;
}

const WIDTHS = {
  default: 'max-w-[1200px]',
  narrow: 'max-w-[960px]',
  full: '',
} as const;

export function Page({ children, width = 'default', className }: PageProps) {
  return <div className={clsx('mx-auto flex w-full flex-col gap-6 pb-8', WIDTHS[width], className)}>{children}</div>;
}

interface PageHeaderProps {
  title: ReactNode;
  /** One short line. Longer help belongs next to the field it explains. */
  description?: ReactNode;
  back?: { to: string; label: string };
  /** The page's single primary action goes last; secondary ones before it. */
  actions?: ReactNode;
  /** Small facts under the title, such as duration or price chips. */
  meta?: ReactNode;
}

export function PageHeader({ title, description, back, actions, meta }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-2">
      {back && (
        <Link
          to={back.to}
          className="material-focus inline-flex w-fit items-center gap-1 rounded-md text-sm font-semibold text-secondary transition-colors hover:text-text"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-balance text-text break-words">{title}</h1>
          {description && <p className="mt-1 max-w-prose text-sm text-secondary">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {meta && <div className="flex flex-wrap items-center gap-2">{meta}</div>}
    </header>
  );
}

interface DetailLayoutProps {
  children: ReactNode;
  /** Read-only summary shown beside the main content; it moves below on small screens. */
  aside?: ReactNode;
}

export function DetailLayout({ children, aside }: DetailLayoutProps) {
  if (!aside) return <div className="flex min-w-0 flex-col gap-5">{children}</div>;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      <div className="min-w-0 lg:sticky lg:top-[calc(var(--header-height)+1rem)]">{aside}</div>
    </div>
  );
}

interface SettingsSectionProps {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

/** Settings row: what it is on the left, its fields in a card on the right. */
export function SettingsSection({ id, title, description, children }: SettingsSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className="grid gap-3 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8"
    >
      <div>
        <h2 id={`${id}-titulo`} className="text-base font-semibold text-text">{title}</h2>
        {description && <p className="mt-1 text-sm text-secondary">{description}</p>}
      </div>
      <div className="min-w-0 rounded-[var(--radius-card)] border border-border bg-surface p-4 sm:p-5">{children}</div>
    </section>
  );
}
