import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AxiosError } from 'axios';
import { z } from 'zod';
import { completeRegistration } from '@/lib/api/registration';
import { useAuthStore } from '@/lib/authStore';
import { backendErrorMessage } from '@/lib/errorMessage';
import { newPasswordSchema } from '@/lib/passwordRules';
import { toast } from '@/lib/toastStore';
import { DASHBOARD_PATH_BY_ROLE } from '@/components/layout/navConfig';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { LocationPicker } from '@/components/ui/LocationPicker';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Textarea } from '@/components/ui/Textarea';
import type { MatchedStudent } from '@/types/registration';
import { ActionLink } from '../ActionLink';

const required = z.string().trim().min(1, 'validation.required');
const schema = z.object({
  firstName: required.max(100),
  lastName: required.max(100),
  email: z.email('validation.email').max(255),
  password: newPasswordSchema,
  address: required.max(300),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  note: z.string().trim().max(300),
  guardianConsent: z.boolean().refine((agreed) => agreed, 'onboarding.parent.details.consentNeeded'),
});
type FormValues = z.infer<typeof schema>;

const CHECKBOX = 'mt-0.5 h-5 w-5 shrink-0';

interface DetailsStepProps {
  token: string;
  students: MatchedStudent[];
  onRestart: () => void;
}

export function DetailsStep({ token, students, onRestart }: DetailsStepProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const free = students.filter((s) => s.available);
  const [chosen, setChosen] = useState<number[]>(free.length === 1 ? [free[0].id] : []);
  const err = (m?: string) => (m ? t(m) : undefined);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', address: '', note: '', guardianConsent: false },
  });
  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      completeRegistration({ ...values, note: values.note || undefined, token, studentIds: chosen }),
    onSuccess: (tokens) => {
      setSession(tokens);
      toast.success(t('onboarding.parent.details.sent'));
      navigate(DASHBOARD_PATH_BY_ROLE[tokens.role]);
    },
  });
  const expired = mutation.error instanceof AxiosError && mutation.error.response?.status === 410;

  if (free.length === 0) {
    return (
      <>
        <p className="text-sm text-slate-700">{t('onboarding.parent.details.allTaken')}</p>
        <ActionLink to="/login">{t('onboarding.welcome.signIn')}</ActionLink>
      </>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={handleSubmit((values) => {
        if (chosen.length > 0) mutation.mutate(values);
      })}
    >
      <Card>
        <CardBody>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 font-semibold text-slate-900">{t('onboarding.parent.details.who')}</legend>
            {students.map((student) => (
              <label key={student.id} className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className={CHECKBOX}
                  disabled={!student.available}
                  checked={chosen.includes(student.id)}
                  onChange={(e) =>
                    setChosen((ids) => (e.target.checked ? [...ids, student.id] : ids.filter((id) => id !== student.id)))
                  }
                />
                <span>
                  <span className="block font-semibold text-slate-900">
                    {student.firstName} {student.lastName}
                  </span>
                  <span className="text-slate-500">
                    {[student.className, student.available ? null : t('onboarding.parent.details.taken')].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </label>
            ))}
            {chosen.length === 0 && <p className="text-sm text-slate-600">{t('onboarding.parent.details.chooseOne')}</p>}
          </fieldset>
        </CardBody>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('onboarding.parent.details.account')}</CardTitle>
        </CardHeader>
        <CardBody className="flex flex-col gap-4">
          <Input label={t('common.firstName')} autoComplete="given-name" required error={err(errors.firstName?.message)} {...register('firstName')} />
          <Input label={t('common.lastName')} autoComplete="family-name" required error={err(errors.lastName?.message)} {...register('lastName')} />
          <Input
            label={t('common.email')}
            type="email"
            autoComplete="email"
            required
            hint={t('onboarding.parent.details.emailHint')}
            error={err(errors.email?.message)}
            {...register('email')}
          />
          <PasswordInput
            label={t('common.password')}
            autoComplete="new-password"
            required
            hint={t('validation.passwordHint')}
            error={err(errors.password?.message)}
            {...register('password')}
          />
        </CardBody>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('onboarding.parent.details.pickup')}</CardTitle>
        </CardHeader>
        <CardBody className="flex flex-col gap-4">
          <Input label={t('common.address')} autoComplete="street-address" required error={err(errors.address?.message)} {...register('address')} />
          <LocationPicker
            label={t('onboarding.parent.details.map')}
            latitude={watch('latitude')}
            longitude={watch('longitude')}
            height={220}
            onChange={(point) => {
              setValue('latitude', point.latitude);
              setValue('longitude', point.longitude);
            }}
          />
          <Textarea label={t('onboarding.parent.details.note')} rows={2} maxLength={300} {...register('note')} />
        </CardBody>
      </Card>
      <div>
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input type="checkbox" className={CHECKBOX} aria-invalid={errors.guardianConsent ? true : undefined} {...register('guardianConsent')} />
          {t('onboarding.parent.details.consent')}
        </label>
        {errors.guardianConsent && <p className="mt-1 text-sm text-red-600">{err(errors.guardianConsent.message)}</p>}
        <Link to="/privacy" target="_blank" className="mt-1 inline-block text-sm font-semibold text-primary-text hover:underline">
          {t('onboarding.parent.details.privacy')}
        </Link>
      </div>
      {mutation.isError && (
        <div role="alert" className="flex flex-col items-start gap-2 text-sm text-red-600">
          {expired ? t('onboarding.parent.details.expired') : backendErrorMessage(mutation.error, t('onboarding.parent.details.failed'))}
          {expired && (
            <Button type="button" variant="secondary" onClick={onRestart}>
              {t('onboarding.parent.details.restart')}
            </Button>
          )}
        </div>
      )}
      <Button type="submit" size="lg" disabled={chosen.length === 0} isLoading={mutation.isPending}>
        {t('onboarding.parent.details.submit')}
      </Button>
    </form>
  );
}
