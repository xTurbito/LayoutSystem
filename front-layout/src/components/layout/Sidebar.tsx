import { NavLink, Link } from 'react-router-dom';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { PanelLeftClose, PanelLeftOpen, LayoutDashboard, LayoutGrid } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { getIcon } from '../lib/iconMapper';
import { preloadRoute } from '../../router/preload';
import { getNavModules } from './navModules';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

interface TooltipState {
  label: string;
  y: number;
  x: number;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user } = useAuth();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const modules = getNavModules(user?.role.modules);

  // padding/margin quedan fijos (no condicionados a collapsed): la marca del
  // aside ya anima su ancho via CSS grid (220ms, ver .app-layout en index.css);
  // si el padding tambien cambiara de golpe al flippear collapsed, el icono
  // "saltaba" a su posicion final antes de que el contenedor terminara de
  // encogerse. Lo unico que anima ahora es el label (ver navLabelClass).
  const linkClass = (isActive: boolean) =>
    clsx(
      'material-state flex min-h-10 cursor-pointer items-center gap-2.5 overflow-hidden rounded-[var(--radius-control)] text-sm no-underline whitespace-nowrap mx-2 px-3 py-2',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
      isActive
        ? 'bg-primary-container text-primary font-semibold'
        : 'text-secondary hover:bg-surface-container hover:text-text',
    );

  // El label se queda montado siempre y se achica junto con el contenedor
  // (misma duracion/easing que .app-layout en index.css) en vez de desmontarse
  // de golpe -- antes el texto desaparecia instantaneo mientras el aside
  // todavia tardaba 220ms en terminar de encogerse, y se sentia como un lag.
  const navLabelClass = clsx(
    'overflow-hidden transition-[max-width,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
    collapsed ? 'max-w-0 opacity-0' : 'ml-0 max-w-[10rem] opacity-100',
  );

  function showTooltip(e: React.MouseEvent<HTMLElement>, label: string) {
    if (!collapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({ label, y: rect.top + rect.height / 2, x: rect.right });
  }

  return (
    <aside className={clsx(
      'fixed top-0 left-0 z-30 w-55',
      'lg:relative lg:z-auto lg:w-auto',
      'flex flex-col h-screen bg-surface overflow-hidden',
      collapsed ? '-translate-x-full lg:translate-x-0' : 'translate-x-0',
      'transition-transform duration-200 ease-in-out lg:transition-none motion-reduce:transition-none',
    )}>

      {/* Tooltip — portal para escapar transforms/overflow del aside */}
      {tooltip && collapsed && createPortal(
        <div
          className="fixed z-[100] -translate-y-1/2 rounded-md bg-navy-deep px-2 py-1 text-xs font-medium whitespace-nowrap text-white shadow-[var(--shadow-2)] pointer-events-none"
          style={{ top: tooltip.y, left: tooltip.x + 8 }}
        >
          {tooltip.label}
        </div>,
        document.body
      )}

      {/* Header */}
      <div
        className="flex items-center justify-between px-3 shrink-0 lg:border-b lg:border-border"
        style={{ height: 'var(--header-height)' }}
      >
        {!collapsed && (
          <Link
            to="/dashboard"
            className="flex min-w-0 items-center gap-2.5 rounded-lg no-underline material-focus"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary shadow-[var(--shadow-1)]">
              <LayoutGrid size={15} />
            </div>
            <div className="min-w-0">
              <span className="block font-black text-sm text-text truncate">LayoutSystem</span>
            </div>
          </Link>
        )}
        <button
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary material-state hover:bg-primary/8 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          onClick={onToggle}
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3">
        <NavLink
          to="/dashboard"
          className={({ isActive }) => linkClass(isActive)}
          aria-label={collapsed ? 'Dashboard' : undefined}
          onMouseEnter={(e) => { showTooltip(e, 'Dashboard'); preloadRoute('/dashboard'); }}
          onFocus={() => preloadRoute('/dashboard')}
          onMouseLeave={() => setTooltip(null)}
        >
          <LayoutDashboard size={16} className="shrink-0" />
          <span className={navLabelClass}>Dashboard</span>
        </NavLink>

        {modules.map((mod) => {
          const Icon = getIcon(mod.icon);
          return (
            <NavLink
              key={mod.route}
              to={mod.route}
              className={({ isActive }) => linkClass(isActive)}
              aria-label={collapsed ? mod.name : undefined}
              onMouseEnter={(e) => { showTooltip(e, mod.name); preloadRoute(mod.route); }}
              onFocus={() => preloadRoute(mod.route)}
              onMouseLeave={() => setTooltip(null)}
            >
              <Icon size={16} className="shrink-0" />
              <span className={navLabelClass}>{mod.name}</span>
            </NavLink>
          );
        })}
      </nav>

    </aside>
  );
}
