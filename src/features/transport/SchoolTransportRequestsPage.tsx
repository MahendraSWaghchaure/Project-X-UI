import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { approveTransportRequestAsSchool, listSchoolTransportRequests, rejectTransportRequestAsSchool } from '@/lib/api/transport';
import { useAuthStore } from '@/lib/authStore';
import { backendErrorMessage } from '@/lib/errorMessage';
import { buildInviteLink } from '@/lib/inviteLink';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { isOpenTransportRequest, type TransportApproval, type TransportRequest } from '@/types/transport';
import { ChooseRouteModal } from './ChooseRouteModal';
import { ParentHelpRequests } from './ParentHelpRequests';
import { ReasonModal } from './ReasonModal';
import { TRANSPORT_REQUESTS_KEY, TransportRequestList } from './TransportRequestList';

/** What the school does next: hand over the invite link, or nothing if the parent already has an account. */
function ApprovedModal({ approval, onClose }: { approval: TransportApproval; onClose: () => void }) {
  const { t } = useTranslation();
  const link = approval.inviteToken ? buildInviteLink(approval.inviteToken) : null;
  const copy = () =>
    navigator.clipboard
      .writeText(link ?? '')
      .then(() => toast.success(t('transportRequest.copied')))
      .catch(() => toast.error(t('transportRequest.copyFailed')));
  return (
    <Modal
      open
      onClose={onClose}
      title={t('transportRequest.approvedTitle', { name: approval.request.studentName })}
      footer={
        <>
          {link && (
            <Button variant="secondary" onClick={() => void copy()}>
              {t('transportRequest.copyLink')}
            </Button>
          )}
          <Button onClick={onClose}>{t('transportRequest.done')}</Button>
        </>
      }
    >
      <p className="text-sm text-slate-700">{t(link ? 'transportRequest.shareInvite' : 'transportRequest.parentHasAccount')}</p>
      {link && <p className="mt-3 select-all break-all rounded-md bg-slate-50 p-3 font-mono text-sm text-slate-700">{link}</p>}
    </Modal>
  );
}

/** School admin: the second and final approval of bus requests. */
export function SchoolTransportRequestsPage() {
  const { t } = useTranslation();
  const schoolId = useAuthStore((s) => s.schoolId)!;
  const queryClient = useQueryClient();
  const [approval, setApproval] = useState<TransportApproval | null>(null);
  const [choosing, setChoosing] = useState<TransportRequest | null>(null);
  const [rejecting, setRejecting] = useState<TransportRequest | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: [TRANSPORT_REQUESTS_KEY] });

  const approve = useMutation({
    mutationFn: (request: TransportRequest) => approveTransportRequestAsSchool(schoolId, request.id),
    onSuccess: (result) => {
      setApproval(result);
      void refresh();
      void queryClient.invalidateQueries({ queryKey: ['student', schoolId, result.request.studentId] });
      void queryClient.invalidateQueries({ queryKey: ['students', schoolId] });
      void queryClient.invalidateQueries({ queryKey: ['children', schoolId] });
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('transportRequest.failed'))),
  });
  const reject = useMutation({
    mutationFn: (reason: string) => rejectTransportRequestAsSchool(schoolId, rejecting!.id, reason),
    onSuccess: () => {
      setRejecting(null);
      void refresh();
      toast.success(t('transportRequest.rejectedToast'));
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('transportRequest.failed'))),
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('transportRequest.title')} subtitle={t('transportRequest.schoolSubtitle')} />
      <ParentHelpRequests schoolId={schoolId} />
      <TransportRequestList
        statuses={['PENDING_SCHOOL', 'NEEDS_ROUTE', 'PENDING_PLATFORM', 'APPROVED', 'REJECTED', 'CANCELLED']}
        scope={schoolId}
        fetchPage={(params) => listSchoolTransportRequests(schoolId, params)}
        renderActions={(request) =>
          isOpenTransportRequest(request.status) && (
            <>
              {request.status === 'NEEDS_ROUTE' && (
                <Button onClick={() => setChoosing(request)}>{t('transportRequest.chooseRoute.button')}</Button>
              )}
              {request.status === 'PENDING_SCHOOL' && (
                <Button
                  disabled={request.blockers.length > 0}
                  isLoading={approve.isPending && approve.variables?.id === request.id}
                  onClick={() => approve.mutate(request)}
                >
                  {t('transportRequest.approve')}
                </Button>
              )}
              <Button variant="secondary" onClick={() => setRejecting(request)}>
                {t(request.status === 'PENDING_PLATFORM' ? 'transportRequest.withdraw' : 'transportRequest.reject')}
              </Button>
            </>
          )
        }
      />
      {approval && <ApprovedModal approval={approval} onClose={() => setApproval(null)} />}
      {choosing && <ChooseRouteModal request={choosing} onClose={() => setChoosing(null)} />}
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
