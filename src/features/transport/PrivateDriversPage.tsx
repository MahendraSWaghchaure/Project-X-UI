import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bus } from 'lucide-react';
import { listIndependentDrivers } from '@/lib/api/drivers';
import { verifyDriverAsPlatform } from '@/lib/api/transport';
import { backendErrorMessage } from '@/lib/errorMessage';
import { formatDate, useIntlLocale } from '@/lib/format';
import { toast } from '@/lib/toastStore';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import type { Driver, DriverVerificationStatus } from '@/types/people';
import { InspectionModal } from './InspectionModal';

const TONE: Record<DriverVerificationStatus, BadgeTone> = {
  PENDING: 'warning',
  VERIFIED: 'success',
  REJECTED: 'danger',
  LICENSE_EXPIRED: 'danger',
};

/** Platform admin: private drivers waiting to be hired. A school can only hire one after their papers are verified here. */
export function PrivateDriversPage() {
  const { t } = useTranslation();
  const locale = useIntlLocale();
  const queryClient = useQueryClient();
  const [inspecting, setInspecting] = useState<Driver | null>(null);
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['drivers-independent'], queryFn: listIndependentDrivers });
  const decide = useMutation({
    mutationFn: ({ id, status }: { id: number; status: DriverVerificationStatus }) => verifyDriverAsPlatform(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['drivers-independent'] });
      toast.success(t('privateDrivers.updated'));
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('privateDrivers.updateFailed'))),
  });
  const busy = (driver: Driver, status: DriverVerificationStatus) =>
    decide.isPending && decide.variables.id === driver.id && decide.variables.status === status;

  const columns: DataColumn<Driver>[] = [
    { key: 'name', header: t('common.name'), primary: true, cell: (d) => `${d.firstName} ${d.lastName}` },
    { key: 'phone', header: t('common.phone'), cell: (d) => d.phone },
    {
      key: 'license',
      header: t('drivers.license'),
      cell: (d) => (
        <>
          {d.licenseNumber}
          {d.licenseExpiry && (
            <span className="block text-xs text-slate-500">{t('drivers.expires', { date: formatDate(d.licenseExpiry, locale) })}</span>
          )}
        </>
      ),
    },
    { key: 'vehicle', header: t('transportRequest.bus'), cell: (d) => d.vehicleRegistrationNumber ?? '—' },
    {
      key: 'status',
      header: t('privateDrivers.documents'),
      cell: (d) => (
        <Badge tone={d.platformVerified ? 'success' : d.verificationStatus === 'VERIFIED' ? 'warning' : TONE[d.verificationStatus]}>
          {t(`enums.verificationStatus.${d.verificationStatus === 'VERIFIED' && !d.platformVerified ? 'PENDING' : d.verificationStatus}`)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">{t('common.actions')}</span>,
      actions: true,
      cell: (d) => (
        <div className="flex flex-wrap justify-end gap-2">
          {!d.platformVerified && (
            <Button size="sm" isLoading={busy(d, 'VERIFIED')} onClick={() => decide.mutate({ id: d.id, status: 'VERIFIED' })}>
              {t('privateDrivers.verify')}
            </Button>
          )}
          {d.verificationStatus !== 'REJECTED' && (
            <Button
              size="sm"
              variant="secondary"
              isLoading={busy(d, 'REJECTED')}
              onClick={() => decide.mutate({ id: d.id, status: 'REJECTED' })}
            >
              {t('transportRequest.reject')}
            </Button>
          )}
          {d.vehicleId != null && (
            <Button size="sm" variant="secondary" onClick={() => setInspecting(d)}>
              {t('transportRequest.recordInspection')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('privateDrivers.title')} subtitle={t('privateDrivers.subtitle')} />
      {isError ? (
        <Card>
          <EmptyState
            icon={Bus}
            title={t('privateDrivers.loadFailed')}
            action={<Button onClick={() => void refetch()}>{t('transportRequest.tryAgain')}</Button>}
          />
        </Card>
      ) : (
        <DataTable
          caption={t('privateDrivers.title')}
          columns={columns}
          rows={data}
          isLoading={isLoading}
          getRowKey={(d) => d.id}
          empty={<EmptyState icon={Bus} title={t('privateDrivers.empty')} />}
        />
      )}
      {inspecting && (
        <InspectionModal
          vehicleId={inspecting.vehicleId!}
          registrationNumber={inspecting.vehicleRegistrationNumber ?? ''}
          onClose={() => setInspecting(null)}
          onSaved={() => setInspecting(null)}
        />
      )}
    </div>
  );
}
