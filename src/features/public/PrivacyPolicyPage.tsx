import { useTranslation } from 'react-i18next';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { formatDate, useIntlLocale } from '@/lib/format';

/** Bump when the policy text changes materially; it's shown at the top of the page. */
const LAST_UPDATED = '2026-12-24';

/** Optional grievance-officer address, set per deployment (VITE_PRIVACY_CONTACT_EMAIL). */
const CONTACT_EMAIL = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL;

/** Section order and the bullet keys each section renders; text lives in locales/{en,hi}.legal.ts. */
const SECTIONS: { id: string; intro?: boolean; bullets?: string[]; body?: boolean }[] = [
  { id: 'collect', intro: true, bullets: ['account', 'children', 'school', 'trips', 'location', 'payments', 'device', 'logs'] },
  { id: 'location', intro: true, bullets: ['driver', 'notice', 'bus', 'parents', 'use'] },
  { id: 'children', intro: true, bullets: ['consent', 'noAds', 'access', 'noSale'] },
  { id: 'use', bullets: ['service', 'safety', 'support', 'security', 'legal'] },
  { id: 'sharing', intro: true, bullets: ['school', 'guardians', 'processors', 'law'] },
  { id: 'retention', body: true },
  { id: 'security', body: true },
  { id: 'rights', intro: true, bullets: ['access', 'correct', 'erase', 'withdraw', 'grievance', 'nominate'] },
  { id: 'deletion', body: true },
  { id: 'changes', body: true },
  { id: 'contact', body: true },
];

/**
 * Public privacy policy at /privacy. Linked from the site footer and used as the privacy-policy URL
 * in the Play Store listing, which also requires it to describe background location and account deletion.
 */
export function PrivacyPolicyPage() {
  const { t } = useTranslation();
  const locale = useIntlLocale();

  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">{t('privacy.title')}</h1>
        <p className="mt-2 text-sm text-ink-muted">{t('privacy.updated', { date: formatDate(LAST_UPDATED, locale) })}</p>
        <p className="mt-6 leading-relaxed text-slate-700">{t('privacy.intro')}</p>

        <nav aria-label={t('privacy.contents')} className="mt-8 rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">{t('privacy.contents')}</p>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-primary-text hover:underline">
                  {i + 1}. {t(`privacy.sections.${s.id}.title`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {SECTIONS.map((s, i) => (
          <section key={s.id} id={s.id} className="mt-10 scroll-mt-24">
            <h2 className="text-xl font-semibold text-ink">
              {i + 1}. {t(`privacy.sections.${s.id}.title`)}
            </h2>
            {s.intro && <p className="mt-3 leading-relaxed text-slate-700">{t(`privacy.sections.${s.id}.intro`)}</p>}
            {s.body && <p className="mt-3 leading-relaxed text-slate-700">{t(`privacy.sections.${s.id}.body`)}</p>}
            {s.bullets && (
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 leading-relaxed text-slate-700">
                {s.bullets.map((b) => (
                  <li key={b}>{t(`privacy.sections.${s.id}.bullets.${b}`)}</li>
                ))}
              </ul>
            )}
            {s.id === 'contact' && CONTACT_EMAIL && (
              <p className="mt-3 leading-relaxed text-slate-700">
                {t('privacy.sections.contact.email')}{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-primary-text underline">
                  {CONTACT_EMAIL}
                </a>
              </p>
            )}
          </section>
        ))}
      </article>
    </PublicLayout>
  );
}
