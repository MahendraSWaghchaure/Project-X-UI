import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

interface ActionLinkProps {
  to: string;
  variant?: 'accent' | 'secondary';
  children: string;
}

/** A full-width link that looks like the large Button (a button nested in a link is invalid HTML). */
export function ActionLink({ to, variant = 'secondary', children }: ActionLinkProps) {
  return (
    <Link
      to={to}
      className={cn(
        'flex min-h-12 w-full items-center justify-center rounded-lg px-6 py-3 text-center text-base font-semibold shadow-sm transition-colors',
        variant === 'accent'
          ? 'bg-accent font-bold text-on-accent hover:bg-accent-hover'
          : 'border border-slate-300 bg-surface text-ink hover:border-primary hover:bg-slate-50',
      )}
    >
      {children}
    </Link>
  );
}
