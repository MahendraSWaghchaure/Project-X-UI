import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTransportRequest, listSchoolTransportRequests } from '@/lib/api/transport';
import { backendErrorMessage } from '@/lib/errorMessage';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import type { Student } from '@/types/attendance';
import { isOpenTransportRequest } from '@/types/transport';
import { RouteStopFields, type RouteStopChoice } from './RouteStopFields';
import { TransportStatusBadge } from './TransportRequestCard';
import { TRANSPORT_REQUESTS_KEY } from './TransportRequestList';

function AddToTransportModal({ schoolId, student, onClose }: { schoolId: number; student: Student; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [choice, setChoice] = useState<RouteStopChoice>({ routeId: '', stopId: '' });
  const [email, setEmail] = useState(student.guardianEmail ?? '');

  const mutation = useMutation({
    mutationFn: () =>
      createTransportRequest(schoolId, {
        studentId: student.id,
        routeId: Number(choice.routeId),
        routeStopId: Number(choice.stopId),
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
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <p className="text-sm text-slate-600">{t('transportRequest.add.help')}</p>
        <RouteStopFields schoolId={schoolId} value={choice} onChange={setChoice} />
        <Input
          label={t('transportRequest.add.email')}
          type="email"
          required
          hint={t('transportRequest.add.emailHint')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" isLoading={mutation.isPending} disabled={!choice.routeId || !choice.stopId || !email.trim()}>
          {t('transportRequest.add.submit')}
        </Button>
      </form>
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
  const pending = latest !== undefined && isOpenTransportRequest(latest.status);

  return (
    <div className="flex flex-col items-start gap-3">
      {latest && latest.status !== 'APPROVED' && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
          <TransportStatusBadge status={latest.status} />
          {latest.rejectionReason ?? [latest.routeName, latest.stopName].filter(Boolean).join(' · ')}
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
