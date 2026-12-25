import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  approveTransportRequestAsPlatform,
  listPlatformTransportRequests,
  rejectTransportRequestAsPlatform,
  verifyDriverAsPlatform,
} from '@/lib/api/transport';
import { backendErrorMessage } from '@/lib/errorMessage';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import type { TransportRequest } from '@/types/transport';
import { InspectionModal } from './InspectionModal';
import { ReasonModal } from './ReasonModal';
import { TRANSPORT_REQUESTS_KEY, TransportRequestList } from './TransportRequestList';

const VEHICLE_BLOCKERS = ['VEHICLE_NOT_INSPECTED', 'VEHICLE_FAILED_INSPECTION', 'VEHICLE_INSPECTION_EXPIRED'];

/** Platform admin: the first approval of every bus request, based on the bus inspection and the driver's papers. */
export function PlatformTransportRequestsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [inspecting, setInspecting] = useState<TransportRequest | null>(null);
  const [rejecting, setRejecting] = useState<TransportRequest | null>(null);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: [TRANSPORT_REQUESTS_KEY] });
  const onError = (error: unknown) => toast.error(backendErrorMessage(error, t('transportRequest.failed')));

  const approve = useMutation({
    mutationFn: (request: TransportRequest) => approveTransportRequestAsPlatform(request.id),
    onSuccess: () => {
      refresh();
      toast.success(t('transportRequest.sentToSchool'));
    },
    onError,
  });
  const verifyDriver = useMutation({
    mutationFn: (request: TransportRequest) => verifyDriverAsPlatform(request.driverId!, 'VERIFIED'),
    onSuccess: () => {
      refresh();
      toast.success(t('transportRequest.driverVerified'));
    },
    onError,
  });
  const reject = useMutation({
    mutationFn: (reason: string) => rejectTransportRequestAsPlatform(rejecting!.id, reason),
    onSuccess: () => {
      setRejecting(null);
      refresh();
      toast.success(t('transportRequest.rejectedToast'));
    },
    onError,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('transportRequest.title')} subtitle={t('transportRequest.platformSubtitle')} />
      <TransportRequestList
        statuses={['PENDING_PLATFORM', 'PENDING_SCHOOL', 'APPROVED', 'REJECTED']}
        scope="platform"
        fetchPage={listPlatformTransportRequests}
        showSchool
        renderActions={(request) =>
          request.status === 'PENDING_PLATFORM' && (
            <>
              {request.blockers.some((b) => VEHICLE_BLOCKERS.includes(b)) && (
                <Button variant="secondary" onClick={() => setInspecting(request)}>
                  {t('transportRequest.recordInspection')}
                </Button>
              )}
              {request.blockers.includes('DRIVER_NOT_VERIFIED') && (
                <Button
                  variant="secondary"
                  isLoading={verifyDriver.isPending && verifyDriver.variables?.id === request.id}
                  onClick={() => verifyDriver.mutate(request)}
                >
                  {t('transportRequest.verifyDriver')}
                </Button>
              )}
              <Button
                disabled={request.blockers.length > 0}
                isLoading={approve.isPending && approve.variables?.id === request.id}
                onClick={() => approve.mutate(request)}
              >
                {t('transportRequest.approve')}
              </Button>
              <Button variant="secondary" onClick={() => setRejecting(request)}>
                {t('transportRequest.reject')}
              </Button>
            </>
          )
        }
      />
      {inspecting && (
        <InspectionModal
          vehicleId={inspecting.vehicleId!}
          registrationNumber={inspecting.vehicleRegistrationNumber!}
          onClose={() => setInspecting(null)}
          onSaved={() => {
            setInspecting(null);
            refresh();
          }}
        />
      )}
      {rejecting && (
        <ReasonModal
          title={t('transportRequest.rejectTitle', { name: rejecting.studentName })}
          isPending={reject.isPending}
          onClose={() => setRejecting(null)}
          onSubmit={(reason) => reject.mutate(reason)}
        />
      )}
    </div>
  );
}
