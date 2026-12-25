import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { newPasswordSchema } from '@/lib/passwordRules';
import { useTranslation } from 'react-i18next';
import { Building2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createSchool,
  getSchoolStatusCounts,
  listPlatformSchools,
  type CreateSchoolRequest,
} from '@/lib/api/schools';
import { toast } from '@/lib/toastStore';
import { backendErrorMessage } from '@/lib/errorMessage';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Tabs } from '@/components/ui/Tabs';
import { LocationPicker } from '@/components/ui/LocationPicker';
import { Modal } from '@/components/ui/Modal';
import { GeoFilterBar, type GeoSelection } from '@/components/ui/GeoFilterBar';
import { useResolvedDistrictIds } from '@/lib/hooks/useResolvedDistrictIds';
import type { School, SchoolStatus } from '@/types/school';
import { phoneSchema } from '@/lib/validation';
import { DistrictAssignmentPicker } from './components/DistrictAssignmentPicker';
import { EditSchoolModal } from './components/EditSchoolModal';
import { SuspendSchoolModal } from './components/SuspendSchoolModal';
import { useReactivateSchool } from './components/useReactivateSchool';

const PAGE_SIZE = 20;
type StatusTab = 'ALL' | SchoolStatus;

// B2: name/city/address/country+state+district/contact email/contact phone are all required on the onboarding form.
const schema = z.object({
  name: z.string().min(1, 'validation.required'),
  address: z.string().min(1, 'validation.required'),
  city: z.string().min(1, 'validation.required'),
  districtId: z.number({ error: 'validation.required' }),
  contactPhone: phoneSchema,
  contactEmail: z.string().min(1, 'validation.required').email('validation.email'),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  adminFirstName: z.string().min(1, 'validation.required'),
  adminLastName: z.string().min(1, 'validation.required'),
  adminEmail: z.string().email('validation.email'),
  adminPassword: newPasswordSchema,
});
type FormValues = z.infer<typeof schema>;

export function SchoolsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const err = (m?: string) => (m ? t(m) : undefined);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<StatusTab>('ALL');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<School | null>(null);
  const [suspending, setSuspending] = useState<School | null>(null);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [geoSelection, setGeoSelection] = useState<GeoSelection>({});
  const { districtIds } = useResolvedDistrictIds(geoSelection);
  const status = tab === 'ALL' ? undefined : tab;

  const { data: pageData, isLoading } = useQuery({
    queryKey: ['schools', status ?? 'ALL', districtIds, page],
    queryFn: () => listPlatformSchools({ status, districtIds, page, size: PAGE_SIZE }),
  });
  const { data: counts } = useQuery({ queryKey: ['schools', 'counts'], queryFn: getSchoolStatusCounts });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const newSchoolLatitude = watch('latitude');
  const newSchoolLongitude = watch('longitude');
  const newSchoolDistrictId = watch('districtId');
  // B3: the map flies here once country+state+district resolve to coordinates (district's own, else its state's).
  const [newSchoolFlyTo, setNewSchoolFlyTo] = useState<{ latitude: number; longitude: number } | null>(null);

  const createMutation = useMutation({
    mutationFn: (values: CreateSchoolRequest) => createSchool(values),
    onSuccess: (school) => {
      queryClient.invalidateQueries({ queryKey: ['schools'] });
      reset();
      setShowOnboardModal(false);
      toast.success(t('platformSchools.created', { name: school.name }));
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('platformSchools.createFailed'))),
  });

  const reactivateMutation = useReactivateSchool();

  const changeTab = (next: string) => {
    setTab(next as StatusTab);
    setPage(0);
  };

  const columns: DataColumn<School>[] = [
    {
      key: 'name',
      header: t('common.school'),
      primary: true,
      cell: (s) => (
        <div>
          <p className="font-medium text-slate-900">{s.name}</p>
          <p className="text-xs text-slate-500">{s.address ? `${s.city} — ${s.address}` : s.city}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('common.status'),
      cell: (s) => <Badge tone={s.status === 'ACTIVE' ? 'success' : 'warning'}>{t(`enums.schoolStatus.${s.status}`, { defaultValue: s.status })}</Badge>,
    },
    {
      key: 'reason',
      header: t('platformSchools.suspensionReason'),
      cell: (s) => (s.status === 'SUSPENDED' ? (s.statusReason ?? t('platformSchools.noReason')) : '—'),
    },
    {
      key: 'actions',
      header: <span className="sr-only">{t('common.actions')}</span>,
      actions: true,
      className: 'text-right',
      cell: (s) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              setEditing(s);
            }}
          >
            {t('common.edit')}
          </Button>
          {s.status === 'ACTIVE' ? (
            <Button
              size="sm"
              variant="danger"
              onClick={(e) => {
                e.stopPropagation();
                setSuspending(s);
              }}
            >
              {t('platformSchools.suspend')}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              isLoading={reactivateMutation.isPending && reactivateMutation.variables === s.id}
              onClick={(e) => {
                e.stopPropagation();
                reactivateMutation.mutate(s.id);
              }}
            >
              {t('platformSchools.reactivate')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('platformSchools.title')}
        actions={<Button onClick={() => setShowOnboardModal(true)}>{t('platformSchools.onboard')}</Button>}
      />

      <Modal open={showOnboardModal} onClose={() => setShowOnboardModal(false)} title={t('platformSchools.onboardTitle')} size="lg">
        <form
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Input label={t('platformSchools.schoolName')} required error={err(errors.name?.message)} {...register('name')} />
          <Input label={t('platformSchools.city')} required error={err(errors.city?.message)} {...register('city')} />
          <Input label={t('common.address')} required className="sm:col-span-2" error={err(errors.address?.message)} {...register('address')} />
          <DistrictAssignmentPicker
            districtId={newSchoolDistrictId}
            onChange={(id) => setValue('districtId', id as number, { shouldValidate: errors.districtId != null })}
            onGeoResolved={setNewSchoolFlyTo}
          />
          {errors.districtId && <p className="-mt-2 text-xs font-medium text-red-600 sm:col-span-2">{err(errors.districtId.message)}</p>}
          <Input label={t('platformSchools.contactPhone')} required error={err(errors.contactPhone?.message)} {...register('contactPhone')} />
          <Input label={t('platformSchools.contactEmail')} type="email" required error={err(errors.contactEmail?.message)} {...register('contactEmail')} />
          <LocationPicker
            label={t('platformSchools.location')}
            latitude={newSchoolLatitude}
            longitude={newSchoolLongitude}
            flyTo={newSchoolFlyTo}
            onChange={(point) => {
              setValue('latitude', point.latitude);
              setValue('longitude', point.longitude);
            }}
            height={220}
            className="mt-4"
          />
          <div className="border-t border-slate-100 pt-4 text-sm font-medium text-slate-500 sm:col-span-2">
            {t('platformSchools.firstAdmin')}
          </div>
          <Input label={t('platformSchools.adminFirstName')} required error={err(errors.adminFirstName?.message)} {...register('adminFirstName')} />
          <Input label={t('platformSchools.adminLastName')} required error={err(errors.adminLastName?.message)} {...register('adminLastName')} />
          <Input label={t('platformSchools.adminEmail')} type="email" required error={err(errors.adminEmail?.message)} {...register('adminEmail')} />
          <PasswordInput
            hint={t('validation.passwordHint')}
            label={t('platformSchools.adminPassword')}
            required
            error={err(errors.adminPassword?.message)}
            {...register('adminPassword')}
          />
          {createMutation.isError && (
            <p className="text-sm text-red-600 sm:col-span-2">
              {backendErrorMessage(createMutation.error, t('platformSchools.createFailedHelp'))}
            </p>
          )}
          <Button type="submit" isLoading={isSubmitting} className="sm:col-span-2 sm:w-fit">
            {t('platformSchools.create')}
          </Button>
        </form>
      </Modal>

      <EditSchoolModal school={editing} onClose={() => setEditing(null)} />

      <SuspendSchoolModal school={suspending} onClose={() => setSuspending(null)} />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          label={t('platformSchools.statusFilter')}
          value={tab}
          onChange={changeTab}
          tabs={[
            { id: 'ALL', label: t('common.all'), count: counts?.all },
            { id: 'ACTIVE', label: t('enums.schoolStatus.ACTIVE'), count: counts?.active },
            { id: 'SUSPENDED', label: t('enums.schoolStatus.SUSPENDED'), count: counts?.suspended },
          ]}
        />
      </div>
      <GeoFilterBar
        value={geoSelection}
        onChange={(next) => {
          setGeoSelection(next);
          setPage(0);
        }}
      />

      <DataTable
        caption={t('platformSchools.listTitle')}
        columns={columns}
        rows={pageData?.content}
        isLoading={isLoading}
        getRowKey={(s) => s.id}
        onRowClick={(s) => navigate(`/platform-admin/schools/${s.id}`)}
        empty={
          <EmptyState
            icon={Building2}
            title={tab === 'ALL' ? t('platformSchools.emptyTitle') : t('platformSchools.emptyFilteredTitle', { status: t(`enums.schoolStatus.${tab}`) })}
          />
        }
      />
      <Pagination
        page={pageData?.page ?? 0}
        totalPages={pageData?.totalPages ?? 0}
        totalElements={pageData?.totalElements}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
