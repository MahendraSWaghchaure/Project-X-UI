import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setSchoolStatus } from '@/lib/api/schools';
import { toast } from '@/lib/toastStore';
import { backendErrorMessage } from '@/lib/errorMessage';

/** Reactivating a suspended school needs no reason, so it is a single call with no dialog. */
export function useReactivateSchool() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (schoolId: number) => setSchoolStatus(schoolId, 'ACTIVE'),
    onSuccess: (school) => {
      queryClient.invalidateQueries({ queryKey: ['schools'] });
      queryClient.invalidateQueries({ queryKey: ['school-overview', school.id] });
      toast.success(t('platformSchools.reactivatedToast', { name: school.name }));
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('platformSchools.statusFailed'))),
  });
}
