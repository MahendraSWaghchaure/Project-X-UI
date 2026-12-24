import { useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { cn } from '@/lib/cn';
import { useOffCanvasMenu } from './useOffCanvasMenu';
import { useDashboardPath } from './navConfig';

const NAV_LINKS = [
  { labelKey: 'publicNav.home', to: '/' },
  { labelKey: 'publicNav.about', to: '/about' },
  { labelKey: 'publicNav.vision', to: '/vision' },
  { labelKey: 'publicNav.benefits', to: '/benefits' },
];

const linkClasses = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
    isActive
      ? 'text-primary-text after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  );

const drawerLinkClasses = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex min-h-11 items-center rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors',
    isActive ? 'bg-primary text-on-primary' : 'text-nav-ink/80 hover:bg-nav-hover hover:text-white',
  );

export function PublicHeader() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const close = () => setMenuOpen(false);
  // A still-logged-in user who clicked the dashboard's logo back to this public page should see a
  // way back in, not a "Sign in" button that makes it look like they were logged out.
  const dashboardPath = useDashboardPath();

  useOffCanvasMenu(menuOpen, close, panelRef);

  return (
    <header className="glass sticky top-0 z-40 border-b border-slate-200">
      <div className="mx-auto flex max-w-[120rem] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-10">
        {/* Phones: hamburger left, logo centered, nav/actions moved into the off-canvas drawer below. */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={t('shell.openMenu')}
          aria-expanded={menuOpen}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex flex-1 justify-center md:flex-none md:justify-start">
          <Logo size="sm" />
        </div>

        <nav aria-label={t('ui.mainNavigation')} className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClasses}>
              {t(link.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {!dashboardPath && (
            <Link to="/driver/register" className="hidden sm:block">
              <Button variant="secondary">{t('publicNav.registerDriver')}</Button>
            </Link>
          )}
          <Link to={dashboardPath ?? '/login'} className="hidden md:block">
            <Button>{dashboardPath ? t('nav.dashboard') : t('publicNav.signIn')}</Button>
          </Link>
        </div>
      </div>

      {/* Mobile off-canvas drawer: mirrors AppShell's own mobile sidebar (scrim, slide-in-left panel, focus
          trap + Escape + scroll lock via useOffCanvasMenu, aria-hidden on the rest of the page while open).
          z-[1100] (not z-50): Leaflet's panes/controls climb up to z-index 1000 and aren't contained by
          `.leaflet-container` (no stacking context of its own), so they'd otherwise render over this
          drawer on any page that mounts a live map under this header - see AppShell.tsx's identical fix. */}
      {menuOpen && (
        <div className="fixed inset-0 z-[1100] md:hidden">
          <div className="absolute inset-0 animate-fade-in bg-scrim backdrop-blur-sm" onClick={close} aria-hidden="true" />
          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('ui.mainNavigation')}
            className="relative flex h-full w-72 max-w-[85vw] animate-slide-in-left flex-col bg-nav-bg text-nav-ink shadow-pop"
          >
            <div className="flex items-center justify-between px-5 pb-4 pt-5">
              <Logo size="sm" tone="light" />
              <button
                type="button"
                onClick={close}
                aria-label={t('shell.closeMenu')}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-nav-muted hover:bg-nav-hover hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label={t('ui.mainNavigation')} className="flex flex-1 flex-col gap-1 px-3 pb-4">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.to === '/'} className={drawerLinkClasses} onClick={close}>
                  {t(link.labelKey)}
                </NavLink>
              ))}
            </nav>
            <div className="flex flex-col gap-2 border-t border-white/10 px-5 py-4">
              {!dashboardPath && (
                <Link to="/driver/register" onClick={close}>
                  <Button variant="secondary" className="w-full">
                    {t('publicNav.registerDriver')}
                  </Button>
                </Link>
              )}
              <Link to={dashboardPath ?? '/login'} onClick={close}>
                <Button className="w-full">{dashboardPath ? t('nav.dashboard') : t('publicNav.signIn')}</Button>
              </Link>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
