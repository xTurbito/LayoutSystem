import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, Monitor, Moon, Sun, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/useTheme';
import { getNextThemePreference, type ThemePreference } from '../../theme/theme';
import ModalShell from '../ui/ModalShell';
import Button from '../ui/Button';

const themeIcons = {
  light: Sun,
  dark: Moon,
  system: Monitor,
} satisfies Record<ThemePreference, typeof Sun>;

const themeLabels = { light: 'claro', dark: 'oscuro', system: 'del sistema' } satisfies Record<ThemePreference, string>;

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/** Top of every page. The left slot is free for a global search; the account menu sits on the right. */
export function TopBar() {
  return (
    <header className="app-topbar">
      <AccountMenu />
    </header>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const { preference, setPreference } = useTheme();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const name = user?.name ?? 'Mi cuenta';
  const ThemeIcon = themeIcons[preference];
  const nextPreference = getNextThemePreference(preference);
  const rowClass =
    'material-focus flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface-container';

  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(e) => {
        // Tabbing out of the open panel closes it instead of leaving it over the page.
        if (open && !ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`Cuenta de ${name}`}
        className="material-focus flex min-h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-1.5 transition-colors hover:bg-surface-container sm:px-2"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary" aria-hidden="true">
          {user ? getInitials(user.name) : '?'}
        </span>
        <span className="hidden max-w-[10rem] truncate text-sm font-semibold text-text md:block">{name}</span>
        <ChevronDown className="hidden h-4 w-4 text-secondary md:block" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 top-full z-40 mt-2 w-72 rounded-[var(--radius-card)] border border-border bg-surface p-2 shadow-[var(--shadow-3)]"
        >
          <div className="border-b border-border px-3 pb-3 pt-1">
            <p className="truncate text-sm font-semibold text-text">{name}</p>
            {user?.email && <p className="truncate text-xs text-secondary">{user.email}</p>}
          </div>
          <div className="flex flex-col gap-1 pt-2">
            <Link to="/perfil" className={rowClass} onClick={() => setOpen(false)}>
              <UserRound className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              Mi perfil
            </Link>
            <button
              type="button"
              className={rowClass}
              onClick={() => setPreference(nextPreference)}
              aria-label={`Tema actual: ${themeLabels[preference]}. Cambiar a tema ${themeLabels[nextPreference]}.`}
            >
              <ThemeIcon className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              Tema {themeLabels[preference]}
            </button>
            <button
              type="button"
              className={`${rowClass} hover:bg-error/10 hover:text-error`}
              onClick={() => {
                setOpen(false);
                setConfirmLogout(true);
              }}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}

      <ModalShell
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title="Cerrar sesión"
        description="¿Seguro que quieres cerrar tu sesión?"
        icon={<LogOut className="h-5 w-5 text-error" />}
      >
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" label="Cancelar" variant="secondary" onClick={() => setConfirmLogout(false)} />
          <Button type="button" label="Cerrar sesión" variant="danger" onClick={logout} />
        </div>
      </ModalShell>
    </div>
  );
}
