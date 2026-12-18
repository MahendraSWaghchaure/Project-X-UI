import { useEffect, useId, useRef, useState, type FocusEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuthStore } from '@/lib/authStore';
import { cn } from '@/lib/cn';
import { DASHBOARD_PATH_BY_ROLE } from './navConfig';

/**
 * Replaces the old always-visible Sign Out button in AppShell's header: a click-to-open account menu showing
 * who's signed in, a role-aware "Dashboard" link (distinct from the logo, which always goes to the public
 * homepage - see Logo.tsx), and Logout in danger red, visually separated by a divider.
 */
export function AccountMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { role, email, clearSession } = useAuthStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    firstItemRef.current?.focus();

    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function onBlurCapture(e: FocusEvent<HTMLDivElement>) {
    if (!containerRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
  }

  function goToDashboard() {
    setOpen(false);
    if (role) navigate(DASHBOARD_PATH_BY_ROLE[role]);
  }

  function logout() {
    setOpen(false);
    clearSession();
    window.location.assign('/login');
  }

  const roleLabel = role ? t(`nav.role.${role}`) : '';

  return (
    <div ref={containerRef} className="relative" onBlur={onBlurCapture}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t('shell.accountMenu')}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:px-2.5"
      >
        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-extrabold uppercase text-on-accent"
        >
          {(email ?? '?').charAt(0)}
        </span>
        <span className="hidden max-w-[11rem] truncate xl:inline">{email}</span>
        <ChevronDown aria-hidden="true" className={cn('h-3.5 w-3.5 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t('shell.accountMenu')}
          className="absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-pop"
        >
          <div className="border-b border-slate-200/70 px-3.5 py-3">
            <p className="truncate text-sm font-semibold text-slate-900">{email}</p>
            <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-slate-500">{roleLabel}</p>
          </div>
          <button
            ref={firstItemRef}
            type="button"
            role="menuitem"
            onClick={goToDashboard}
            className="flex min-h-11 w-full items-center gap-2.5 px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('nav.dashboard')}
          </button>
          <div role="separator" aria-hidden="true" className="my-1 border-t border-slate-200/70" />
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="flex min-h-11 w-full items-center gap-2.5 px-3.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('common.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}
