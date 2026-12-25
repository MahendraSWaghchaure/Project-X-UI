import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelMyTransportRequest, listMyTransportRequests } from '@/lib/api/transport';
import { backendErrorMessage } from '@/lib/errorMessage';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { isOpenTransportRequest } from '@/types/transport';
import { TransportStatusBadge } from './TransportRequestCard';

const KEY = 'my-transport-requests';

/** On the parent's home screen: how far their own bus requests have got. Hidden when there is nothing to follow. */
export function MyTransportRequests() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({ queryKey: [KEY], queryFn: listMyTransportRequests });
  const cancel = useMutation({
    mutationFn: cancelMyTransportRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [KEY] });
      toast.success(t('myTransport.cancelled'));
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('transportRequest.failed'))),
  });
  // An approved child shows up in the normal cards, and a cancelled request needs nothing more.
  const shown = data?.filter((r) => isOpenTransportRequest(r.status) || r.status === 'REJECTED') ?? [];

  if (isError) return <p className="text-sm text-alert-700">{t('transportRequest.loadFailed')}</p>;
  if (shown.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('myTransport.title')}</CardTitle>
      </CardHeader>
      <CardBody>
        <ul className="divide-y divide-slate-100">
          {shown.map((request) => (
            <li key={request.id} className="flex flex-col items-start gap-2 py-3 text-sm">
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">
                  {request.studentName} <span className="font-normal text-slate-500">· {request.schoolName}</span>
                </p>
                <TransportStatusBadge
                  status={request.status}
                  label={request.status === 'NEEDS_ROUTE' ? t('myTransport.withSchool') : undefined}
                />
              </div>
              <p className="text-slate-700">
                {request.status === 'REJECTED'
                  ? t('transportRequest.rejectedBecause', { reason: request.rejectionReason })
                  : t(`myTransport.next.${request.status}`)}
              </p>
              {isOpenTransportRequest(request.status) && (
                <Button
                  variant="secondary"
                  isLoading={cancel.isPending && cancel.variables === request.id}
                  onClick={() => cancel.mutate(request.id)}
                >
                  {t('myTransport.cancel')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
