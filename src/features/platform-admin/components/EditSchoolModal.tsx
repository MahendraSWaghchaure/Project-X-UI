import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateSchool, type UpdateSchoolRequest } from '@/lib/api/schools';
import { toast } from '@/lib/toastStore';
import { backendErrorMessage } from '@/lib/errorMessage';
import { optionalPhoneSchema } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { LocationPicker } from '@/components/ui/LocationPicker';
import { Modal } from '@/components/ui/Modal';
import type { School } from '@/types/school';
import { DistrictAssignmentPicker } from './DistrictAssignmentPicker';

const editSchema = z.object({
  name: z.string().min(1, 'validation.required'),
  address: z.string().min(1, 'validation.required'),
  city: z.string().min(1, 'validation.required'),
  state: z.string().optional(),
  pincode: z.string().optional(),
  districtId: z.number().optional(),
  contactPhone: optionalPhoneSchema,
  contactEmail: z.string().email('validation.email').optional().or(z.literal('')),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});
type EditFormValues = z.infer<typeof editSchema>;

function EditSchoolForm({ school, onDone }: { school: School; onDone: () => void }) {
  const { t } = useTranslation();
  const err = (m?: string) => (m ? t(m) : undefined);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      name: school.name,
      address: school.address,
      city: school.city,
      state: school.state ?? '',
      pincode: school.pincode ?? '',
      districtId: school.districtId ?? undefined,
      contactPhone: school.contactPhone ?? '',
      contactEmail: school.contactEmail ?? '',
      latitude: school.location?.latitude,
      longitude: school.location?.longitude,
    },
  });
  const latitude = watch('latitude');
  const longitude = watch('longitude');
  const districtId = watch('districtId');

  const updateMutation = useMutation({
    // The server clears the dismissal time when it is missing, and this form does not edit it - so send it back as is.
    // A blank phone must be left out: the server rejects an empty string as an invalid number.
    mutationFn: (values: UpdateSchoolRequest) =>
      updateSchool(school.id, {
        ...values,
        contactPhone: values.contactPhone || undefined,
        dismissalTime: school.dismissalTime ?? undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schools'] });
      queryClient.invalidateQueries({ queryKey: ['school-overview', school.id] });
      toast.success(t('platformSchools.updated'));
      onDone();
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('platformSchools.updateFailed'))),
  });

  return (
    <form
      onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <Input id={`school-name-${school.id}`} label={t('platformSchools.schoolName')} error={err(errors.name?.message)} {...register('name')} />
      <Input id={`school-city-${school.id}`} label={t('platformSchools.city')} error={err(errors.city?.message)} {...register('city')} />
      <Input
        id={`school-address-${school.id}`}
        label={t('common.address')}
        className="sm:col-span-2"
        error={err(errors.address?.message)}
        {...register('address')}
      />
      <Input id={`school-state-${school.id}`} label={t('platformSchools.state')} {...register('state')} />
      <Input id={`school-pincode-${school.id}`} label={t('platformSchools.pincode')} {...register('pincode')} />
      <DistrictAssignmentPicker districtId={districtId} onChange={(id) => setValue('districtId', id)} />
      <Input
        id={`school-contact-phone-${school.id}`}
        label={t('platformSchools.contactPhone')}
        error={err(errors.contactPhone?.message)}
        {...register('contactPhone')}
      />
      <Input
        id={`school-contact-email-${school.id}`}
        label={t('platformSchools.contactEmail')}
        type="email"
        error={err(errors.contactEmail?.message)}
        {...register('contactEmail')}
      />
      <LocationPicker
        label={t('platformSchools.location')}
        latitude={latitude}
        longitude={longitude}
        onChange={(point) => {
          setValue('latitude', point.latitude);
          setValue('longitude', point.longitude);
        }}
        height={220}
        className="mt-4"
      />
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" isLoading={isSubmitting}>
          {t('common.save')}
        </Button>
        <Button type="button" variant="secondary" onClick={onDone}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}

/** Edits a school's details; closed while `school` is null. */
export function EditSchoolModal({ school, onClose }: { school: School | null; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Modal open={school !== null} onClose={onClose} title={t('platformSchools.editTitle')} size="lg">
      {school && <EditSchoolForm key={school.id} school={school} onDone={onClose} />}
    </Modal>
  );
}
