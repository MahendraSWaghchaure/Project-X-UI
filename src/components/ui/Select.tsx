import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  useId,
  Children,
  isValidElement,
  type SelectHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type MutableRefObject,
} from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useTranslation } from 'react-i18next';
import { FIELD_CLASSES, FIELD_ERROR_CLASSES, FieldLabel } from './Input';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  /** Renders a trailing accent-coloured `*` after the label and sets `aria-required`. */
  required?: boolean;
  /**
   * Adds a text input at the top of the open panel that filters the option list (case-insensitive
   * substring match) as the user types. Opt-in rather than default-on so existing call sites with
   * short option lists (and their tests) keep their exact current behaviour unless they ask for it -
   * turn it on for long lists (e.g. the state/district geo selects).
   */
  searchable?: boolean;
}

interface OptionMeta {
  value: string;
  label: string;
  disabled: boolean;
  /** Index into the full (unfiltered) options array - what `commit`/DOM ids key off. */
  originalIndex: number;
}

/** Flattens an <option>'s children (plain text, numbers, `{a} {b}`, conditional strings...) into display text. */
function nodeToText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join('');
  if (isValidElement(node)) return nodeToText((node.props as { children?: ReactNode }).children);
  return '';
}

function readOptions(children: ReactNode): OptionMeta[] {
  const out: OptionMeta[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child) || child.type !== 'option') return;
    const p = child.props as { value?: string | number | readonly string[]; children?: ReactNode; disabled?: boolean };
    out.push({
      value: p.value === undefined ? '' : String(p.value),
      label: nodeToText(p.children).trim(),
      disabled: !!p.disabled,
      originalIndex: out.length,
    });
  });
  return out;
}

/**
 * A REAL native <select> stays in the DOM (so `register()`, controlled `value`/`onChange`, forms
 * and the a11y tree all keep working with zero call-site changes) but the OPEN option list is our
 * own styled panel, not the browser's native popup.
 *
 * Why: verified in a real browser (Chrome, both themes) that the native popup does not reliably
 * pick up the app's day/night tokens - `color-scheme` + explicit `<option>` colors still rendered
 * a near-white popup in night theme, i.e. exactly the "unreadable" bug report. Browsers don't let
 * CSS fully restyle the native popup, so we intercept opening (preventDefault on mousedown /
 * navigation keys) and render our own `role="listbox"` panel instead, then commit the choice back
 * onto the native element with a real `change` event so every existing onChange/register consumer
 * is unaffected.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, required, searchable, className, id, children, disabled, onBlur, value, defaultValue, ...props }, forwardedRef) => {
    const { t } = useTranslation();
    // Always derive the fallback id from useId() (never from the label text alone) - two Select
    // instances with the same label (e.g. a filter bar and a modal both having "Country") must not
    // collide in the DOM, which breaks `<label for>` association for one of them.
    const autoId = useId();
    const selectId = id ?? autoId;
    const messageId = `${selectId}-msg`;
    const [open, setOpen] = useState(false);
    const [highlighted, setHighlighted] = useState(0);
    const [search, setSearch] = useState('');
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const nodeRef = useRef<HTMLSelectElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const typeaheadRef = useRef('');
    const typeaheadTimer = useRef<number | undefined>(undefined);

    const options = useMemo(() => readOptions(children), [children]);
    const currentDomValue = nodeRef.current?.value ?? '';

    // When searchable, the visible list narrows to whatever matches the typed text (case-insensitive
    // substring). `highlighted` always indexes into THIS array so keyboard nav/commit stay simple,
    // while each option's `originalIndex` keeps DOM option ids stable regardless of filtering.
    const visibleOptions = useMemo(() => {
      if (!searchable || !search.trim()) return options;
      const needle = search.trim().toLowerCase();
      return options.filter((o) => o.label.toLowerCase().includes(needle));
    }, [options, search, searchable]);

    const setRefs = (node: HTMLSelectElement | null) => {
      nodeRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) (forwardedRef as MutableRefObject<HTMLSelectElement | null>).current = node;
    };

    // Close on outside click/tap.
    useEffect(() => {
      if (!open) return;
      const onDocDown = (e: PointerEvent) => {
        if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
      };
      document.addEventListener('pointerdown', onDocDown);
      return () => document.removeEventListener('pointerdown', onDocDown);
    }, [open]);

    // Clear any previous filter text every time the panel opens (closing it doesn't commit).
    useEffect(() => {
      if (open) setSearch('');
    }, [open]);

    // Highlight the current selection whenever the panel opens, or re-highlight the first match as
    // the search text narrows the list.
    useEffect(() => {
      if (!open) return;
      const cur = nodeRef.current?.value ?? '';
      const idx = visibleOptions.findIndex((o) => o.value === cur);
      setHighlighted(idx >= 0 ? idx : visibleOptions.findIndex((o) => !o.disabled));
    }, [open, visibleOptions]);

    // Auto-focus the search box every time the panel opens.
    useEffect(() => {
      if (open && searchable) searchInputRef.current?.focus();
    }, [open, searchable]);

    const firstEnabledIndex = () => visibleOptions.findIndex((o) => !o.disabled);
    const lastEnabledIndex = () => {
      for (let i = visibleOptions.length - 1; i >= 0; i--) if (!visibleOptions[i].disabled) return i;
      return -1;
    };
    const nextEnabledIndex = (from: number, dir: 1 | -1) => {
      if (visibleOptions.length === 0) return from;
      let i = from;
      for (let step = 0; step < visibleOptions.length; step++) {
        i = i + dir;
        if (i < 0) i = visibleOptions.length - 1;
        if (i >= visibleOptions.length) i = 0;
        if (!visibleOptions[i].disabled) return i;
      }
      return from;
    };

    const commit = (idx: number) => {
      const opt = visibleOptions[idx];
      const node = nodeRef.current;
      if (!opt || opt.disabled || !node) return;
      node.value = opt.value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
      setOpen(false);
      node.focus();
    };

    const handleMouseDown = (e: ReactMouseEvent<HTMLSelectElement>) => {
      if (disabled) return;
      e.preventDefault();
      nodeRef.current?.focus();
      setOpen((o) => !o);
    };

    const handleKeyDown = (e: ReactKeyboardEvent<HTMLSelectElement>) => {
      if (disabled) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!open) setOpen(true);
        else setHighlighted((h) => nextEnabledIndex(h, 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) setOpen(true);
        else setHighlighted((h) => nextEnabledIndex(h, -1));
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (open) commit(highlighted);
        else setOpen(true);
        return;
      }
      if (e.key === 'Escape') {
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        return;
      }
      if (e.key === 'Home') {
        if (open) {
          e.preventDefault();
          setHighlighted(firstEnabledIndex());
        }
        return;
      }
      if (e.key === 'End') {
        if (open) {
          e.preventDefault();
          setHighlighted(lastEnabledIndex());
        }
        return;
      }
      if (e.key === 'Tab') {
        setOpen(false);
        return;
      }
      // Once a searchable Select's panel is open, focus has already moved to its search input (see
      // the auto-focus effect above), so this plain-typeahead branch only ever fires for a
      // non-searchable Select or before the panel opens - it never double-handles typed characters.
      if (e.key.length === 1 && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        window.clearTimeout(typeaheadTimer.current);
        typeaheadRef.current += e.key.toLowerCase();
        const needle = typeaheadRef.current;
        const match = visibleOptions.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(needle));
        if (match >= 0) {
          if (open) setHighlighted(match);
          else commit(match);
        }
        typeaheadTimer.current = window.setTimeout(() => {
          typeaheadRef.current = '';
        }, 600);
      }
    };

    // Keydown on the search input itself: it owns ArrowUp/Down/Enter/Escape navigation while the
    // user is typing to filter (typed characters are the filter text, not select-typeahead).
    const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlighted((h) => nextEnabledIndex(h, 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlighted((h) => nextEnabledIndex(h, -1));
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        commit(highlighted);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        nodeRef.current?.focus();
        return;
      }
      if (e.key === 'Tab') {
        setOpen(false);
      }
    };

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <FieldLabel htmlFor={selectId} required={required}>
            {label}
          </FieldLabel>
        )}
        <div ref={wrapRef} className="relative">
          <select
            id={selectId}
            ref={setRefs}
            disabled={disabled}
            value={value}
            defaultValue={defaultValue}
            aria-invalid={error ? true : undefined}
            aria-required={required ? true : undefined}
            aria-describedby={error ? messageId : undefined}
            aria-expanded={open}
            aria-haspopup="listbox"
            onMouseDown={handleMouseDown}
            onKeyDown={handleKeyDown}
            onBlur={(e) => {
              // Deferred so a mousedown on a panel option (which calls preventDefault) still commits
              // before we close, and so focus moving to our own search input (searchable Select)
              // never closes the panel it just opened - only an actual blur away from the whole
              // control (outside click/tap is handled separately above) does.
              window.setTimeout(() => {
                if (wrapRef.current && document.activeElement && wrapRef.current.contains(document.activeElement)) return;
                setOpen(false);
              }, 0);
              onBlur?.(e);
            }}
            className={cn(FIELD_CLASSES, 'w-full cursor-pointer appearance-none pr-8', error && FIELD_ERROR_CLASSES, className)}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted transition-transform',
              open && 'rotate-180',
            )}
          />
          {open && !disabled && options.length > 0 && (
            <div
              // z-[1000] clears Leaflet's own internal pane/control z-indices (it goes up to 1000 for
              // its zoom controls) so an open panel renders ON TOP of a map below it, never clipped
              // behind it; `top-[calc(100%+8px)]` (vs. the trigger's bottom edge) plus this being its
              // own bordered/shadowed surface keeps a visible gap instead of the panel looking fused
              // to whatever sits beneath it.
              className="absolute left-0 right-0 top-[calc(100%+8px)] z-[1000] overflow-hidden rounded-lg border border-line bg-surface shadow-pop animate-pop-in"
            >
              {searchable && (
                <div className="border-b border-line p-1.5">
                  <div className="relative">
                    <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onKeyDown={handleSearchKeyDown}
                      placeholder={t('common.search')}
                      aria-label={t('common.search')}
                      className="w-full rounded-md border border-slate-200 bg-surface py-1.5 pl-8 pr-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                </div>
              )}
              <ul
                role="listbox"
                tabIndex={-1}
                aria-activedescendant={
                  visibleOptions[highlighted] ? `${selectId}-opt-${visibleOptions[highlighted].originalIndex}` : undefined
                }
                className="max-h-60 overflow-auto p-1"
              >
                {visibleOptions.length === 0 && (
                  <li className="px-3 py-2 text-sm text-ink-muted">{t('common.noResults')}</li>
                )}
                {visibleOptions.map((opt, idx) => {
                  const selected = currentDomValue === opt.value;
                  const active = idx === highlighted;
                  return (
                    <li
                      key={`${opt.value}-${opt.originalIndex}`}
                      id={`${selectId}-opt-${opt.originalIndex}`}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={opt.disabled || undefined}
                      onMouseEnter={() => !opt.disabled && setHighlighted(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        if (!opt.disabled) commit(idx);
                      }}
                      className={cn(
                        'flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm',
                        opt.disabled && 'cursor-not-allowed opacity-50',
                        !opt.disabled && active && 'bg-primary text-on-primary',
                        !opt.disabled && !active && 'text-ink hover:bg-surface-2',
                      )}
                    >
                      <span className="truncate">{opt.label || ' '}</span>
                      {selected && (
                        <Check aria-hidden="true" className={cn('h-4 w-4 shrink-0', active ? 'text-on-primary' : 'text-primary')} />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
        {error && (
          <span id={messageId} className="text-xs font-medium text-red-600">
            {error}
          </span>
        )}
      </div>
    );
  },
);
Select.displayName = 'Select';
