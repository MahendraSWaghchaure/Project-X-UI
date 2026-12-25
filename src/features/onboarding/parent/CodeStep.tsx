import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { requestRegistrationCode, verifyRegistrationCode } from '@/lib/api/registration';
import { backendErrorMessage } from '@/lib/errorMessage';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import type { MatchedStudent } from '@/types/registration';

const RESEND_AFTER_SECONDS = 30;
const CODE_LENGTH = 6;

/** Which of our own messages to show; anything else falls back to the server's. */
const ERROR_KEY_BY_STATUS: Record<number, string> = { 400: 'wrong', 410: 'expired' };

interface CodeStepProps {
  token: string;
  schoolId: number;
  phone: string;
  onResent: (token: string) => void;
  onVerified: (students: MatchedStudent[]) => void;
  onAskSchool: () => void;
}

export function CodeStep({ token, schoolId, phone, onResent, onVerified, onAskSchool }: CodeStepProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(RESEND_AFTER_SECONDS);
  useEffect(() => {
    if (wait === 0) return;
    const id = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

  const verify = useMutation({ mutationFn: () => verifyRegistrationCode(token, code), onSuccess: onVerified });
  const resend = useMutation({
    mutationFn: () => requestRegistrationCode(schoolId, phone),
    onSuccess: (session) => onResent(session.token),
  });
  const status = verify.error instanceof AxiosError ? verify.error.response?.status : undefined;
  const errorKey = status ? ERROR_KEY_BY_STATUS[status] : undefined;

  return (
    <>
      <Card>
        <CardBody>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              verify.mutate();
            }}
          >
            <Input
              label={t('onboarding.parent.code.label')}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={CODE_LENGTH}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            {verify.isError && (
              <p role="alert" className="text-sm text-red-600">
                {errorKey
                  ? t(`onboarding.parent.code.${errorKey}`)
                  : backendErrorMessage(verify.error, t('onboarding.parent.code.failed'))}
              </p>
            )}
            <Button type="submit" size="lg" disabled={code.length !== CODE_LENGTH} isLoading={verify.isPending}>
              {t('onboarding.parent.code.submit')}
            </Button>
            <Button type="button" variant="secondary" disabled={wait > 0} isLoading={resend.isPending} onClick={() => resend.mutate()}>
              {wait > 0 ? t('onboarding.parent.code.resendIn', { seconds: wait }) : t('onboarding.parent.code.resend')}
            </Button>
            {resend.isError && (
              <p role="alert" className="text-sm text-red-600">
                {backendErrorMessage(resend.error, t('onboarding.parent.find.failed'))}
              </p>
            )}
          </form>
        </CardBody>
      </Card>
      <div className="flex flex-col items-start gap-2 text-sm text-slate-600">
        <p>{t('onboarding.parent.code.noCode')}</p>
        <Button variant="secondary" onClick={onAskSchool}>
          {t('onboarding.parent.code.askSchool')}
        </Button>
      </div>
    </>
  );
}
