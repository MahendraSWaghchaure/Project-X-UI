import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Phone } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY } from '@/lib/contact';
import { InquiryModal } from './InquiryModal';

const linkClasses = 'rounded text-nav-muted transition-colors hover:text-white';

const contactIconButton =
  'flex h-11 w-11 items-center justify-center rounded-full text-nav-muted transition-colors hover:bg-white/10 hover:text-white';

export function PublicFooter() {
  const { t } = useTranslation();
  const [inquiryOpen, setInquiryOpen] = useState(false);

  return (
    <footer className="relative bg-nav-bg text-nav-ink">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent to-transparent opacity-70" />
      <div className="mx-auto grid max-w-[120rem] grid-cols-2 gap-x-6 gap-y-10 px-4 py-14 sm:px-6 lg:px-10 md:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div className="col-span-2 md:col-span-1">
          <Logo size="md" tone="light" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-nav-muted">{t('pub.footer.tagline')}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-white">{t('pub.footer.company')}</p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            <li><Link to="/about" className={linkClasses}>{t('publicNav.about')}</Link></li>
            <li><Link to="/vision" className={linkClasses}>{t('publicNav.vision')}</Link></li>
            <li><Link to="/benefits" className={linkClasses}>{t('publicNav.benefits')}</Link></li>
            <li><Link to="/privacy" className={linkClasses}>{t('privacy.title')}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-white">{t('pub.footer.getStarted')}</p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            <li><Link to="/login" className={linkClasses}>{t('publicNav.signIn')}</Link></li>
            <li><Link to="/driver/register" className={linkClasses}>{t('publicNav.registerDriver')}</Link></li>
          </ul>
        </div>
        <div className="col-span-2 md:col-span-1">
          <p className="text-xs font-bold uppercase tracking-widest text-white">{t('pub.footer.contact')}</p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInquiryOpen(true)}
              aria-label={t('ui.footer.callUs', { phone: CONTACT_PHONE_DISPLAY })}
              title={t('ui.footer.callUs', { phone: CONTACT_PHONE_DISPLAY })}
              className={contactIconButton}
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setInquiryOpen(true)}
              aria-label={t('ui.footer.emailUs', { email: CONTACT_EMAIL })}
              title={t('ui.footer.emailUs', { email: CONTACT_EMAIL })}
              className={contactIconButton}
            >
              <Mail className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-nav-muted sm:px-6">
        {t('pub.footer.rights', { year: new Date().getFullYear() })}
      </div>
      <InquiryModal open={inquiryOpen} onClose={() => setInquiryOpen(false)} />
    </footer>
  );
}
