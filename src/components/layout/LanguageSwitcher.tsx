import { useTranslation } from 'react-i18next';
import { Select } from '@/components/ui/Select';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  return (
    <Select
      value={i18n.resolvedLanguage}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      className="h-9 px-2 text-xs font-semibold hover:border-slate-400"
      aria-label={t('shell.language')}
    >
      <option value="en">EN</option>
      <option value="hi">हिं</option>
    </Select>
  );
}
