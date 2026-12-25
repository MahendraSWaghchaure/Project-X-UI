import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { chooseTransportRoute } from '@/lib/api/transport';
import { backendErrorMessage } from '@/lib/errorMessage';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { TransportRequest } from '@/types/transport';
import { RouteStopFields, type RouteStopChoice } from './RouteStopFields';
import { TRANSPORT_REQUESTS_KEY } from './TransportRequestList';

/** The school answers a parent's request with a route and stop; Sunju checks it next. */
export function ChooseRouteModal({ request, onClose }: { request: TransportRequest; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [choice, setChoice] = useState<RouteStopChoice>({ routeId: '', stopId: '' });
  const home =
    request.homeLatitude !== null && request.homeLongitude !== null
      ? { latitude: request.homeLatitude, longitude: request.homeLongitude }
      : null;
  const mutation = useMutation({
    mutationFn: () => chooseTransportRoute(request.schoolId, request.id, Number(choice.routeId), Number(choice.stopId)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [TRANSPORT_REQUESTS_KEY] });
      toast.success(t('transportRequest.add.sent'));
      onClose();
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('transportRequest.failed'))),
  });
  return (
    <Modal open onClose={onClose} title={t('transportRequest.chooseRoute.title', { name: request.studentName })}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <RouteStopFields schoolId={request.schoolId} value={choice} onChange={setChoice} home={home} />
        <Button type="submit" isLoading={mutation.isPending} disabled={!choice.routeId || !choice.stopId}>
          {t('transportRequest.chooseRoute.submit')}
        </Button>
      </form>
    </Modal>
  );
}
