import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/cn';

const TRIGGER_PX = 70;
const MAX_PULL_PX = 110;

/**
 * App-only pull-to-refresh: dragging down from the very top of the page refetches every query on
 * screen. Only engages when the page is scrolled to the top and the drag starts outside a map or
 * horizontally scrollable area, so it never fights Leaflet panning or table scrolling.
 */
export function PullToRefresh({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (window.scrollY > 0 || refreshing || target?.closest('.leaflet-container, [data-no-pull-refresh], [aria-modal="true"]')) {
        startY.current = null;
        return;
      }
      startY.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (startY.current == null) return;
      const delta = e.touches[0].clientY - startY.current;
      if (delta <= 0 || window.scrollY > 0) {
        pullRef.current = 0;
        setPull(0);
        return;
      }
      // Rubber-band: the further you pull, the less it moves.
      const eased = Math.min(MAX_PULL_PX, delta * 0.5);
      pullRef.current = eased;
      setPull(eased);
    };
    const onEnd = () => {
      if (startY.current == null) return;
      startY.current = null;
      if (pullRef.current >= TRIGGER_PX) {
        setRefreshing(true);
        void queryClient.refetchQueries({ type: 'active' }).finally(() => {
          setRefreshing(false);
          pullRef.current = 0;
          setPull(0);
        });
      } else {
        pullRef.current = 0;
        setPull(0);
      }
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [queryClient, refreshing]);

  const height = refreshing ? 48 : pull;
  const ready = pull >= TRIGGER_PX;

  return (
    <>
      <div
        aria-live="polite"
        className="flex items-end justify-center overflow-hidden text-xs font-semibold text-slate-500 transition-[height] duration-150"
        style={{ height }}
      >
        {height > 8 && (
          <span className="mb-2 flex items-center gap-2">
            <RefreshCw
              aria-hidden="true"
              className={cn('h-4 w-4 transition-transform', refreshing && 'animate-spin')}
              style={refreshing ? undefined : { transform: `rotate(${pull * 3}deg)` }}
            />
            {refreshing ? t('shell.refreshing') : ready ? t('shell.releaseToRefresh') : t('shell.pullToRefresh')}
          </span>
        )}
      </div>
      {children}
    </>
  );
}
