import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { askSchoolForHelp } from '@/lib/api/registration';
import { backendErrorMessage } from '@/lib/errorMessage';
import { phoneSchema } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import type { SchoolDirectoryEntry } from '@/types/registration';
import { ActionLink } from '../ActionLink';

const required = z.string().trim().min(1, 'validation.required');
const schema = z.object({
  parentName: required.max(100),
  phone: phoneSchema,
  childName: required.max(100),
  className: z.string().trim().max(64),
});
type FormValues = z.infer<typeof schema>;

/** For a number that did not match. The school checks it; this screen never says whether the child is on its register. */
export function AskSchoolStep({ school, phone }: { school: SchoolDirectoryEntry; phone: string }) {
  const { t } = useTranslation();
  const err = (m?: string) => (m ? t(m) : undefined);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { parentName: '', phone, childName: '', className: '' } });
  const mutation = useMutation({
    mutationFn: ({ className, ...values }: FormValues) =>
      askSchoolForHelp({ ...values, className: className || undefined, schoolId: school.id }),
  });

  if (mutation.isSuccess) {
    return (
      <>
        <p role="status" className="text-sm leading-relaxed text-slate-700">
          {t('onboarding.parent.ask.sent', { school: school.name })}
        </p>
        <ActionLink to="/">{t('onboarding.school.done')}</ActionLink>
      </>
    );
  }
  return (
    <Card>
      <CardBody>
        <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit((values) => mutation.mutate(values))}>
          <Input label={t('onboarding.school.name')} autoComplete="name" required error={err(errors.parentName?.message)} {...register('parentName')} />
          <Input label={t('common.phone')} type="tel" autoComplete="tel" required error={err(errors.phone?.message)} {...register('phone')} />
          <Input label={t('onboarding.parent.ask.child')} required error={err(errors.childName?.message)} {...register('childName')} />
          <Input label={t('onboarding.parent.ask.class')} error={err(errors.className?.message)} {...register('className')} />
          {mutation.isError && (
            <p role="alert" className="text-sm text-red-600">
              {backendErrorMessage(mutation.error, t('onboarding.school.error'))}
            </p>
          )}
          <Button type="submit" size="lg" isLoading={mutation.isPending}>
            {t('onboarding.parent.ask.submit')}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
