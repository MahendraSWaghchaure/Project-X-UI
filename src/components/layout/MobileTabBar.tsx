import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Bus,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  Home,
  MapPin,
  Menu,
  MessageSquareWarning,
  School,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Role } from '@/types/auth';
import type { NavItem } from './navConfig';

const ICON_BY_LABEL: Record<string, LucideIcon> = {
  dashboard: Home,
  trackBus: MapPin,
  myChildren: Users,
  payments: CreditCard,
  todaysTrips: Bus,
  payroll: Wallet,
  grievances: MessageSquareWarning,
  myClass: ClipboardCheck,
  myPeriods: CalendarClock,
  exams: BookOpen,
  alerts: AlertTriangle,
  classrooms: GraduationCap,
  trips: Bus,
  arrivals: ClipboardCheck,
  schools: School,
};

/** The four most-used destinations per role; everything else stays in the "More" drawer. */
const TABS_BY_ROLE: Record<Role, string[]> = {
  PARENT: ['dashboard', 'trackBus', 'myChildren', 'payments'],
  DRIVER: ['dashboard', 'todaysTrips', 'payroll', 'grievances'],
  TEACHER: ['dashboard', 'myClass', 'exams', 'alerts'],
  SCHOOL_ADMIN: ['dashboard', 'classrooms', 'trips', 'arrivals'],
  PLATFORM_ADMIN: ['dashboard', 'schools', 'grievances', 'payments'],
};

interface MobileTabBarProps {
  role: Role;
  navItems: NavItem[];
  onMore: () => void;
  moreOpen: boolean;
}

/**
 * App-only bottom navigation (the website keeps the drawer). Uses the role's own nav items, so a
 * tab the user can't access (e.g. "My class" for a teacher who isn't a class teacher) simply
 * doesn't appear.
 */
export function MobileTabBar({ role, navItems, onMore, moreOpen }: MobileTabBarProps) {
  const { t } = useTranslation();
  const tabs = TABS_BY_ROLE[role]
    .map((key) => navItems.find((item) => item.labelKey === key))
    .filter((item): item is NavItem => !!item);

  const base =
    'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors';

  return (
    <nav
      aria-label={t('shell.primaryTabs')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-xl">
        {tabs.map((item) => {
          const Icon = ICON_BY_LABEL[item.labelKey] ?? Home;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => cn(base, isActive ? 'text-primary-text' : 'text-slate-500 hover:text-slate-800')}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                      isActive && 'bg-primary-soft',
                    )}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="max-w-full truncate">{t(`nav.${item.labelKey}`)}</span>
                </>
              )}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          aria-expanded={moreOpen}
          className={cn(base, moreOpen ? 'text-primary-text' : 'text-slate-500 hover:text-slate-800')}
        >
          <span className="flex h-7 w-12 items-center justify-center rounded-full">
            <Menu aria-hidden="true" className="h-5 w-5" />
          </span>
          <span>{t('shell.more')}</span>
        </button>
      </div>
    </nav>
  );
}
