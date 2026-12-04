import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { TopBar } from './TopBar';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1024);
  const location = useLocation();
  const toggle = () => setCollapsed((c) => !c);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.innerWidth < 1024) setCollapsed(true);
  }, [location.pathname]);

  return (
    <div className={clsx('app-layout', collapsed && 'app-layout--collapsed')}>

      {/* Skip link — primer foco del teclado, salta la navegación */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
      >
        Saltar al contenido
      </a>

      {/* Backdrop — solo móvil cuando el sidebar está abierto */}
      {!collapsed && (
        <div
          className="fixed inset-0 z-20 bg-[var(--scrim)] lg:hidden"
          onClick={toggle}
        />
      )}

      <Sidebar collapsed={collapsed} onToggle={toggle} />

      {/* Mobile nav: hidden while the drawer is open so it never overlaps it */}
      {collapsed && <BottomNav onOpenMenu={toggle} />}

      <main id="main-content" className="app-layout__content">
        <TopBar />
        {/* Fixed height (not auto) so pages can use h-full/flex-1; 3.5rem is the
            net height of the TopBar that precedes this box. */}
        <div key={location.pathname} className="h-[calc(100%-var(--header-height))] animate-page-in">
          <Outlet />
        </div>
      </main>

    </div>
  );
}
