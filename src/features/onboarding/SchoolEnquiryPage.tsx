import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { submitInquiry } from '@/lib/api/inquiries';
import { backendErrorMessage } from '@/lib/errorMessage';
import { phoneSchema } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { ActionLink } from './ActionLink';
import { OnboardingLayout } from './OnboardingLayout';

const schema = z.object({
  schoolName: z.string().trim().min(1, 'validation.required').max(200),
  city: z.string().trim().min(1, 'validation.required').max(100),
  name: z.string().trim().min(1, 'validation.required').max(100),
  phone: phoneSchema,
  note: z.string().trim().max(1000),
});
type FormValues = z.infer<typeof schema>;

/** The platform team reads this in its inquiries list, so the labels stay in English whatever language the visitor uses. */
function toInquiry({ schoolName, city, name, phone, note }: FormValues) {
  const lines = ['New school enquiry', `School: ${schoolName}`, `City: ${city}`];
  if (note) lines.push(`Note: ${note}`);
  return { name, contact: phone, message: lines.join('\n') };
}

export function SchoolEnquiryPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const err = (m?: string) => (m ? t(m) : undefined);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { schoolName: '', city: '', name: '', phone: '', note: '' },
  });
  const mutation = useMutation({
    mutationFn: (values: FormValues) => submitInquiry(toInquiry(values)),
    onSuccess: () => setSent(true),
  });

  if (sent) {
    return (
      <OnboardingLayout title={t('onboarding.school.sentTitle')} subtitle={t('onboarding.school.sentBody')}>
        <ActionLink to="/">{t('onboarding.school.done')}</ActionLink>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout title={t('onboarding.school.title')} subtitle={t('onboarding.school.subtitle')} backTo="/register">
      <Card>
        <CardBody>
          <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate className="flex flex-col gap-4">
            <Input label={t('onboarding.school.schoolName')} required error={err(errors.schoolName?.message)} {...register('schoolName')} />
            <Input label={t('onboarding.school.city')} required error={err(errors.city?.message)} {...register('city')} />
            <Input label={t('onboarding.school.name')} autoComplete="name" required error={err(errors.name?.message)} {...register('name')} />
            <Input
              label={t('common.phone')}
              type="tel"
              autoComplete="tel"
              required
              error={err(errors.phone?.message)}
              {...register('phone')}
            />
            <Textarea label={t('onboarding.school.note')} rows={3} maxLength={1000} {...register('note')} />
            {mutation.isError && (
              <p role="alert" className="text-sm text-red-600">
                {backendErrorMessage(mutation.error, t('onboarding.school.error'))}
              </p>
            )}
            <Button type="submit" size="lg" isLoading={mutation.isPending}>
              {t('onboarding.school.submit')}
            </Button>
          </form>
        </CardBody>
      </Card>
    </OnboardingLayout>
  );
}
