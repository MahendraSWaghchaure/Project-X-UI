import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listRoutes } from '@/lib/api/routes';
import { createTransportRequest, listSchoolTransportRequests } from '@/lib/api/transport';
import { backendErrorMessage } from '@/lib/errorMessage';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import type { Student } from '@/types/attendance';
import { TransportStatusBadge } from './TransportRequestCard';
import { TRANSPORT_REQUESTS_KEY } from './TransportRequestList';

function AddToTransportModal({ schoolId, student, onClose }: { schoolId: number; student: Student; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [routeId, setRouteId] = useState('');
  const [stopId, setStopId] = useState('');
  const [email, setEmail] = useState(student.guardianEmail ?? '');
  const { data: routes, isLoading, isError } = useQuery({ queryKey: ['routes', schoolId], queryFn: () => listRoutes(schoolId) });
  const usable = routes?.filter((r) => r.active && r.stops.length > 0) ?? [];
  const stops = usable.find((r) => String(r.id) === routeId)?.stops ?? [];

  const mutation = useMutation({
    mutationFn: () =>
      createTransportRequest(schoolId, {
        studentId: student.id,
        routeId: Number(routeId),
        routeStopId: Number(stopId),
        guardianEmail: email.trim(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [TRANSPORT_REQUESTS_KEY] });
      toast.success(t('transportRequest.add.sent'));
      onClose();
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('transportRequest.failed'))),
  });

  return (
    <Modal open onClose={onClose} title={t('transportRequest.add.title', { name: student.firstName })}>
      {isError ? (
        <p className="text-sm text-alert-700">{t('transportRequest.add.routesFailed')}</p>
      ) : !isLoading && usable.length === 0 ? (
        <p className="text-sm text-slate-700">
          {t('transportRequest.add.noRoutes')}{' '}
          <Link to="/school-admin/routes" className="font-semibold text-primary-text hover:underline">
            {t('transportRequest.add.goToRoutes')}
          </Link>
        </p>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <p className="text-sm text-slate-600">{t('transportRequest.add.help')}</p>
          <Select
            label={t('transportRequest.add.route')}
            required
            disabled={isLoading}
            value={routeId}
            onChange={(e) => {
              setRouteId(e.target.value);
              setStopId('');
            }}
          >
            <option value="">{t('transportRequest.add.chooseRoute')}</option>
            {usable.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
          <Select
            label={t('transportRequest.add.stop')}
            required
            disabled={!routeId}
            value={stopId}
            onChange={(e) => setStopId(e.target.value)}
          >
            <option value="">{t('transportRequest.add.chooseStop')}</option>
            {stops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
          <Input
            label={t('transportRequest.add.email')}
            type="email"
            required
            hint={t('transportRequest.add.emailHint')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" isLoading={mutation.isPending} disabled={!routeId || !stopId || !email.trim()}>
            {t('transportRequest.add.submit')}
          </Button>
        </form>
      )}
    </Modal>
  );
}

/** For a student who does not use the school bus yet: start a request, or see how far the latest one has got. */
export function AddToTransport({ schoolId, student }: { schoolId: number; student: Student }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: [TRANSPORT_REQUESTS_KEY, schoolId, 'student', student.id],
    queryFn: () => listSchoolTransportRequests(schoolId, { studentId: student.id, size: 1 }),
  });
  const latest = data?.content[0];
  const pending = latest?.status === 'PENDING_PLATFORM' || latest?.status === 'PENDING_SCHOOL';

  return (
    <div className="flex flex-col items-start gap-3">
      {latest && latest.status !== 'APPROVED' && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
          <TransportStatusBadge status={latest.status} />
          {latest.rejectionReason ?? `${latest.routeName}${latest.stopName ? ` · ${latest.stopName}` : ''}`}
        </div>
      )}
      {isError && <p className="text-sm text-alert-700">{t('transportRequest.loadFailed')}</p>}
      {pending ? (
        <Link to="/school-admin/transport-requests" className="text-sm font-semibold text-primary-text hover:underline">
          {t('transportRequest.add.viewRequests')}
        </Link>
      ) : (
        <Button disabled={isLoading} onClick={() => setOpen(true)}>
          {t('transportRequest.add.button')}
        </Button>
      )}
      {open && <AddToTransportModal schoolId={schoolId} student={student} onClose={() => setOpen(false)} />}
    </div>
  );
}
