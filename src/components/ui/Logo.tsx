import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';

const SIZE_CLASSES = {
  sm: { icon: 30, brand: 'text-xl', tag: 'text-[9px]', gap: 'gap-2.5' },
  md: { icon: 38, brand: 'text-2xl', tag: 'text-[10px]', gap: 'gap-3' },
  lg: { icon: 56, brand: 'text-4xl sm:text-5xl', tag: 'text-xs sm:text-sm', gap: 'gap-3.5' },
} as const;

interface LogoProps {
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  /**
   * `auto` (default): wordmark follows the theme (brand blue in day, light blue at night).
   * `light`: always white wordmark - for surfaces that are dark in both themes (sidebar, footer, brand panel).
   * `onBrand`: white wordmark + white badge, for the blue brand panel where a coloured badge would vanish.
   * `dark` is kept for older call sites and behaves like `auto`.
   */
  tone?: 'auto' | 'light' | 'dark' | 'onBrand';
  /** Where the logo links. Pass `null` to render a plain (non-link) logo, e.g. when already inside a link. */
  to?: string | null;
}

/** The logo's own colours. Fixed on purpose: the mark looks the same in the day and night themes. */
const LOGO_BLUE = '#1e4edb';
const LOGO_YELLOW = '#ffd700';

const SUN_RAYS = 'M222 80V112M125 119L149 143M320 119L296 143M86 217H118';
const SUN = 'M159 265A79 79 0 1 1 301 224Q222 243 159 265Z';
/** Each dash is drawn on its own, so the route keeps the exact rhythm of the approved artwork. */
const ROUTE_DASHES =
  'M323 167L334 168M365 171L392 178M414 196Q416 208 399 218M373 232L346 241M316 250L289 258M259 265L232 272M203 279L176 289M148 301L123 314M102 336Q95 348 103 359M126 382L152 391M182 397L210 400M241 403L268 404M300 404L327 403';

/**
 * The mark: a rising sun over a dashed route that winds down to a stop - "Sunju", the journey tracked to a safe
 * arrival. Keep it in step with `public/favicon.svg`, which is also the source for the app icons and splash.
 */
export function BrandMark({ size, inverse }: { size: number; inverse?: boolean }) {
  const badge = inverse ? '#fff' : LOGO_BLUE;
  const route = inverse ? LOGO_BLUE : '#fff';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 500 500"
      fill="none"
      strokeWidth="14"
      strokeLinecap="round"
      className="shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="500" height="500" rx="113" fill={badge} />
      <path d={SUN_RAYS} stroke={LOGO_YELLOW} />
      <path d={SUN} fill={LOGO_YELLOW} />
      <path d={ROUTE_DASHES} stroke={route} />
      <circle cx="375" cy="400" r="27" fill={route} />
    </svg>
  );
}

/** Brand mark + "Sunju" wordmark + tagline. The whole thing is a link to `/` (React Router) wherever it appears. */
export function Logo({ size = 'md', className, tone = 'auto', to = '/' }: LogoProps) {
  const { t } = useTranslation();
  const { icon, brand, tag, gap } = SIZE_CLASSES[size];
  const light = tone === 'light' || tone === 'onBrand';
  const content = (
    <>
      <BrandMark size={icon} inverse={tone === 'onBrand'} />
      <span className="inline-flex flex-col leading-none">
        <span className={cn('font-logo font-bold tracking-tight', brand, light ? 'text-white' : 'text-primary-text')}>
          Sunju
        </span>
        <span
          className={cn('mt-1 whitespace-nowrap font-logo font-medium uppercase tracking-[0.18em]', tag, light ? 'text-white/70' : 'text-primary-text')}
        >
          {t('ui.logoTagline')}
        </span>
      </span>
    </>
  );
  const classes = cn('inline-flex items-center rounded-lg', gap, className);

  if (to === null) return <span className={classes}>{content}</span>;
  return (
    <Link to={to} aria-label={t('ui.logoHome')} className={cn(classes, 'transition-opacity hover:opacity-90')}>
      {content}
    </Link>
  );
}
