import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Logo } from '@/components/ui/Logo';

interface OnboardingLayoutProps {
  title: string;
  subtitle?: string;
  /** Where the back link goes; omit on the first screen. */
  backTo?: string;
  children: ReactNode;
}

/** Shared frame for the signed-out "getting started" screens: back link, language switch, heading, content. */
export function OnboardingLayout({ title, subtitle, backTo, children }: OnboardingLayoutProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between gap-3 px-4 py-3">
        {backTo ? (
          <Link to={backTo} className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-text hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('onboarding.back')}
          </Link>
        ) : (
          <span />
        )}
        <LanguageSwitcher />
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 pb-10 pt-4">
        <div className="flex flex-col gap-4">
          <Logo size="md" to={null} />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{subtitle}</p>}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
