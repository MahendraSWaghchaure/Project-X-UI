import { useTranslation } from 'react-i18next';
import { Card, CardBody } from '@/components/ui/Card';
import { ActionLink } from './ActionLink';
import { OnboardingLayout } from './OnboardingLayout';

const STEPS = ['ask', 'open', 'password'] as const;

/** Parents and school staff cannot create an account by themselves: this explains how the school's invite works. */
export function InviteOnlyPage({ audience }: { audience: 'parent' | 'staff' }) {
  const { t } = useTranslation();
  return (
    <OnboardingLayout
      title={t(`onboarding.invite.${audience}.title`)}
      subtitle={t(`onboarding.invite.${audience}.subtitle`)}
      backTo="/register"
    >
      <Card>
        <CardBody>
          <ol className="flex flex-col gap-4">
            {STEPS.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-relaxed text-slate-700">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary-text">
                  {index + 1}
                </span>
                {t(step === 'ask' ? `onboarding.invite.${audience}.ask` : `onboarding.invite.${step}`)}
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>
      <ActionLink to="/login">{t('onboarding.invite.signIn')}</ActionLink>
    </OnboardingLayout>
  );
}
