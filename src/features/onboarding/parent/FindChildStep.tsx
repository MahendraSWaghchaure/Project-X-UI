import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@tanstack/react-query';
import { requestRegistrationCode, searchSchools } from '@/lib/api/registration';
import { backendErrorMessage } from '@/lib/errorMessage';
import { useDebounced } from '@/lib/useDebounced';
import { PHONE_REGEX } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import type { SchoolDirectoryEntry } from '@/types/registration';

/** The server ignores anything shorter. */
const MIN_QUERY = 3;

function SchoolSearch({ onPick }: { onPick: (school: SchoolDirectoryEntry) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const q = useDebounced(text.trim(), 300);
  const { data, isFetching, isError } = useQuery({
    queryKey: ['school-directory', q],
    queryFn: () => searchSchools(q),
    enabled: q.length >= MIN_QUERY,
  });
  return (
    <div className="flex flex-col gap-2">
      <Input
        label={t('onboarding.parent.find.school')}
        required
        autoComplete="off"
        hint={t('onboarding.parent.find.schoolHint')}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div aria-live="polite" className="text-sm text-slate-600">
        {isFetching && t('onboarding.parent.find.searching')}
        {isError && !isFetching && t('onboarding.parent.find.searchFailed')}
        {data?.length === 0 && !isFetching && (
          <>
            {t('onboarding.parent.find.noSchool')}{' '}
            <Link to="/register/school" className="font-semibold text-primary-text hover:underline">
              {t('onboarding.parent.find.tellUs')}
            </Link>
          </>
        )}
      </div>
      {data && data.length > 0 && (
        <ul className="flex flex-col divide-y divide-slate-100 rounded-lg border border-slate-200">
          {data.map((school) => (
            <li key={school.id}>
              <button
                type="button"
                className="flex min-h-11 w-full flex-col items-start px-3 py-2 text-left hover:bg-slate-50"
                onClick={() => onPick(school)}
              >
                <span className="text-sm font-semibold text-slate-900">{school.name}</span>
                {school.city && <span className="text-xs text-slate-500">{school.city}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface FindChildStepProps {
  school: SchoolDirectoryEntry | null;
  onSchoolChange: (school: SchoolDirectoryEntry | null) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  onSent: (token: string) => void;
}

export function FindChildStep({ school, onSchoolChange, phone, onPhoneChange, onSent }: FindChildStepProps) {
  const { t } = useTranslation();
  const [phoneError, setPhoneError] = useState(false);
  const mutation = useMutation({
    mutationFn: () => requestRegistrationCode(school!.id, phone),
    onSuccess: (session) => onSent(session.token),
  });

  return (
    <Card>
      <CardBody>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const valid = PHONE_REGEX.test(phone);
            setPhoneError(!valid);
            if (school && valid) mutation.mutate();
          }}
        >
          {school ? (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
              <p className="min-w-0 text-sm">
                <span className="block font-semibold text-slate-900">{school.name}</span>
                <span className="text-slate-500">{school.city}</span>
              </p>
              <Button type="button" variant="ghost" onClick={() => onSchoolChange(null)}>
                {t('onboarding.parent.find.change')}
              </Button>
            </div>
          ) : (
            <SchoolSearch onPick={onSchoolChange} />
          )}
          <Input
            label={t('onboarding.parent.find.phone')}
            type="tel"
            autoComplete="tel"
            required
            hint={t('onboarding.parent.find.phoneHint')}
            error={phoneError ? t('validation.phone') : undefined}
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value.replace(/[\s-]/g, ''))}
          />
          {mutation.isError && (
            <p role="alert" className="text-sm text-red-600">
              {backendErrorMessage(mutation.error, t('onboarding.parent.find.failed'))}
            </p>
          )}
          <Button type="submit" size="lg" disabled={!school} isLoading={mutation.isPending}>
            {t('onboarding.parent.find.submit')}
          </Button>
          <p className="text-sm text-slate-600">{t('onboarding.parent.find.privacy')}</p>
        </form>
      </CardBody>
    </Card>
  );
}
