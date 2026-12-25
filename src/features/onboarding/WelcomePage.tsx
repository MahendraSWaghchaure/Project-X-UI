import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDashboardPath } from '@/components/layout/navConfig';
import { ActionLink } from './ActionLink';
import { OnboardingLayout } from './OnboardingLayout';

/** First screen of the mobile app when nobody is signed in. */
export function WelcomePage() {
  const { t } = useTranslation();
  const dashboardPath = useDashboardPath();
  if (dashboardPath) return <Navigate to={dashboardPath} replace />;

  return (
    <OnboardingLayout title={t('onboarding.welcome.title')} subtitle={t('onboarding.welcome.subtitle')}>
      <div className="flex flex-col gap-3">
        <ActionLink to="/login" variant="accent">
          {t('onboarding.welcome.signIn')}
        </ActionLink>
        <ActionLink to="/register">{t('onboarding.welcome.register')}</ActionLink>
      </div>
      <p className="text-sm text-slate-600">{t('onboarding.welcome.inviteHint')}</p>
      <Link to="/privacy" className="mt-auto flex min-h-11 items-center justify-center text-sm text-slate-500 hover:text-primary-text">
        {t('privacy.title')}
      </Link>
    </OnboardingLayout>
  );
}
