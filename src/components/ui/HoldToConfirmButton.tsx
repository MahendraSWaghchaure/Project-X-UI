import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface HoldToConfirmButtonProps {
  /** Runs once the button has been held for the full duration. */
  onConfirm: () => void;
  /** How long the press must last, in milliseconds. */
  holdMs?: number;
  /** Read out and shown under the button, e.g. "Press and hold for 2 seconds". */
  hint: string;
  /** Announced while the press is in progress. */
  holdingLabel: string;
  disabled?: boolean;
  isLoading?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * A danger button that only fires after a sustained press (touch, mouse, or Space/Enter held down), so a bump in a
 * moving vehicle can't send it - but, unlike a confirm dialog, it needs no second tap to find under stress.
 */
export function HoldToConfirmButton({
  onConfirm,
  holdMs = 2000,
  hint,
  holdingLabel,
  disabled,
  isLoading,
  className,
  children,
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintId = useRef(`hold-hint-${Math.random().toString(36).slice(2)}`).current;

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  const begin = () => {
    if (disabled || isLoading || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, holdMs);
  };

  useEffect(() => cancel, []);

  const isHoldKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        aria-describedby={hintId}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        onPointerDown={begin}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!isHoldKey(e)) return;
          e.preventDefault();
          if (!e.repeat) begin();
        }}
        onKeyUp={(e) => {
          if (isHoldKey(e)) cancel();
        }}
        onBlur={cancel}
        className={cn(
          'relative inline-flex min-h-12 touch-none select-none items-center justify-center gap-2 overflow-hidden rounded-lg bg-red-600 px-6 py-3 text-base font-semibold text-white shadow-sm',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cn('absolute inset-y-0 left-0 bg-red-900/60 motion-reduce:transition-none', holding ? 'w-full' : 'w-0 transition-none')}
          style={holding ? { transition: `width ${holdMs}ms linear` } : undefined}
        />
        <span className="relative">{children}</span>
      </button>
      <span id={hintId} className="text-center text-xs text-slate-600">
        {hint}
      </span>
      <span role="status" aria-live="assertive" className="sr-only">
        {holding ? holdingLabel : ''}
      </span>
    </div>
  );
}
