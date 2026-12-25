import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setSchoolStatus } from '@/lib/api/schools';
import { toast } from '@/lib/toastStore';
import { backendErrorMessage } from '@/lib/errorMessage';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import type { School } from '@/types/school';

/** Suspending needs a reason (shown in the list and required by the server); reactivating does not. */
export function SuspendSchoolModal({ school, onClose }: { school: School | null; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (school) {
      setReason('');
      setTouched(false);
    }
  }, [school]);

  const mutation = useMutation({
    mutationFn: () => setSchoolStatus(school!.id, 'SUSPENDED', reason.trim()),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['schools'] });
      queryClient.invalidateQueries({ queryKey: ['school-overview', updated.id] });
      toast.success(t('platformSchools.suspendedToast', { name: updated.name }));
      onClose();
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('platformSchools.statusFailed'))),
  });

  const missing = touched && reason.trim().length === 0;
  return (
    <Modal open={school !== null} onClose={onClose} title={t('platformSchools.suspendTitle', { name: school?.name ?? '' })}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (reason.trim().length > 0) mutation.mutate();
        }}
      >
        <p className="text-sm text-slate-600">{t('platformSchools.suspendHelp')}</p>
        <Textarea
          label={t('platformSchools.suspensionReason')}
          value={reason}
          maxLength={500}
          onChange={(e) => setReason(e.target.value)}
          error={missing ? t('common.reasonRequired') : undefined}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="danger" isLoading={mutation.isPending}>
            {t('platformSchools.suspend')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
