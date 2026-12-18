import { useEffect, useId, useRef, useState, type FocusEvent } from 'react';
import { Moon, Sun, SunMoon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme/ThemeContext';
import type { ThemeMode } from '@/lib/theme/themeCore';

const OPTIONS: { mode: ThemeMode; Icon: typeof Sun; labelKey: string }[] = [
  { mode: 'auto', Icon: SunMoon, labelKey: 'ui.theme.auto' },
  { mode: 'day', Icon: Sun, labelKey: 'ui.theme.day' },
  { mode: 'night', Icon: Moon, labelKey: 'ui.theme.night' },
];

/**
 * Compact Auto / Day / Night control: shows only the current mode's icon as a single button. Hovering reveals
 * the dropdown of all three options for mouse users, but it also opens on click/tap and on keyboard focus +
 * Enter/Space (native `<button>` activation), so touch and keyboard users aren't shut out by a hover-only menu.
 * Closes on picking an option, an outside click, tabbing out, or Escape. `onDark` styles it for the always-dark
 * sidebar (AppShell still uses the default styling; the footer no longer renders this control at all).
 */
export function ThemeToggle({ className, onDark }: { className?: string; onDark?: boolean }) {
  const { t } = useTranslation();
  const { mode, theme, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const current = OPTIONS.find((o) => o.mode === mode) ?? OPTIONS[0];
  const CurrentIcon = current.Icon;
  const currentLabel = t('ui.theme.current', { theme: t(`ui.theme.${theme}`) });

  useEffect(() => {
    if (!open) return;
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

  function choose(value: ThemeMode) {
    setMode(value);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onBlurCapture(e: FocusEvent<HTMLDivElement>) {
    if (!containerRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative inline-block', className)}
      onMouseEnter={() => setOpen(true)}
      onBlur={onBlurCapture}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t('ui.theme.label')}
        title={currentLabel}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-full border transition-colors',
          onDark
            ? 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'
            : 'border-slate-200 bg-surface/80 text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        )}
      >
        <CurrentIcon className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={menuId}
          role="radiogroup"
          aria-label={t('ui.theme.label')}
          className={cn(
            'absolute right-0 top-full z-20 mt-1.5 flex flex-col gap-0.5 whitespace-nowrap rounded-xl border p-1 shadow-pop',
            onDark ? 'border-white/15 bg-nav-bg' : 'border-slate-200 bg-surface',
          )}
        >
          {OPTIONS.map(({ mode: value, Icon, labelKey }) => {
            const selected = mode === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => choose(value)}
                className={cn(
                  'flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors',
                  selected
                    ? 'bg-primary text-on-primary shadow-sm'
                    : onDark
                      ? 'text-white/70 hover:bg-white/10 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t(labelKey)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
