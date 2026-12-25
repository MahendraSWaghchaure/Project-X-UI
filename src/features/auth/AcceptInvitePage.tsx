import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { newPasswordSchema } from '@/lib/passwordRules';
import { acceptInvitation } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/authStore';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';
import { DASHBOARD_PATH_BY_ROLE } from '@/components/layout/navConfig';

const schema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'auth.passwordsMismatch',
    path: ['confirmPassword'],
  });
type FormValues = z.infer<typeof schema>;

export function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const err = (m?: string) => (m ? t(m) : undefined);
  const setSession = useAuthStore((state) => state.setSession);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    if (!token) return;
    setServerError(null);
    try {
      const tokens = await acceptInvitation(token, values.newPassword);
      setSession(tokens);
      // Only a parent has a profile to complete (home address, for the bus route); everyone else starts on their dashboard.
      navigate(tokens.role === 'PARENT' ? '/parent/complete-profile' : DASHBOARD_PATH_BY_ROLE[tokens.role]);
    } catch {
      setServerError(t('auth.accept.invalid'));
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4">
      <Logo size="lg" />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{t('auth.accept.title')}</CardTitle>
          <p className="mt-1 text-sm text-slate-500">{t('auth.accept.subtitle')}</p>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <PasswordInput
              hint={t('validation.passwordHint')}
              label={t('auth.newPassword')}
              required
              error={err(errors.newPassword?.message)}
              {...register('newPassword')}
            />
            <PasswordInput
              label={t('auth.confirmPassword')}
              required
              error={err(errors.confirmPassword?.message)}
              {...register('confirmPassword')}
            />
            {serverError && <p className="text-sm text-red-600">{serverError}</p>}
            <Button type="submit" isLoading={isSubmitting} className="mt-2 w-full">
              {t('auth.accept.submit')}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
