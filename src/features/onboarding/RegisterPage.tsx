import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bus, ChevronRight, GraduationCap, School, Users } from 'lucide-react';
import { OnboardingLayout } from './OnboardingLayout';

const CHOICES = [
  { key: 'parent', to: '/register/parent', icon: Users },
  { key: 'driver', to: '/driver/register', icon: Bus },
  { key: 'staff', to: '/register/staff', icon: GraduationCap },
  { key: 'school', to: '/register/school', icon: School },
] as const;

/** "How will you use Sunju?" - sends each kind of newcomer to the way in that applies to them. */
export function RegisterPage() {
  const { t } = useTranslation();
  return (
    <OnboardingLayout title={t('onboarding.register.title')} subtitle={t('onboarding.register.subtitle')} backTo="/">
      <ul className="flex flex-col gap-3">
        {CHOICES.map(({ key, to, icon: Icon }) => (
          <li key={key}>
            <Link
              to={to}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-surface p-4 shadow-card transition-colors hover:border-primary/50"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-text">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{t(`onboarding.register.${key}.title`)}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{t(`onboarding.register.${key}.body`)}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-center text-sm text-slate-600">
        {t('onboarding.register.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-primary-text hover:underline">
          {t('onboarding.welcome.signIn')}
        </Link>
      </p>
    </OnboardingLayout>
  );
}
