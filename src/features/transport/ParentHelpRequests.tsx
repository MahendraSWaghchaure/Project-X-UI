import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listParentHelpRequests, markParentHelpHandled } from '@/lib/api/registration';
import { backendErrorMessage } from '@/lib/errorMessage';
import { formatDate, useIntlLocale } from '@/lib/format';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';

const PAGE_SIZE = 5;
const KEY = 'parent-help-requests';

/** Parents whose number did not match a student record. Hidden while there are none. */
export function ParentHelpRequests({ schoolId }: { schoolId: number }) {
  const { t } = useTranslation();
  const locale = useIntlLocale();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const { data, isError } = useQuery({
    queryKey: [KEY, schoolId, page],
    queryFn: () => listParentHelpRequests(schoolId, page, PAGE_SIZE),
  });
  const handled = useMutation({
    mutationFn: (id: number) => markParentHelpHandled(schoolId, id),
    onSuccess: () => {
      setPage(0);
      void queryClient.invalidateQueries({ queryKey: [KEY] });
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('transportRequest.failed'))),
  });

  if (isError) return <p className="text-sm text-alert-700">{t('parentHelp.loadFailed')}</p>;
  if (!data || data.totalElements === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('parentHelp.title')}</CardTitle>
        <p className="mt-1 text-sm text-slate-600">{t('parentHelp.help')}</p>
      </CardHeader>
      <CardBody>
        <ul className="divide-y divide-slate-100">
          {data.content.map((message) => (
            <li key={message.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div className="min-w-0 break-words">
                <p className="font-semibold text-slate-900">
                  {[message.childName, message.className].filter(Boolean).join(' · ')}
                </p>
                <p className="text-slate-600">
                  {message.parentName} · +{message.phone} · {formatDate(message.createdAt, locale)}
                </p>
              </div>
              <Button
                variant="secondary"
                isLoading={handled.isPending && handled.variables === message.id}
                onClick={() => handled.mutate(message.id)}
              >
                {t('parentHelp.done')}
              </Button>
            </li>
          ))}
        </ul>
        <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </CardBody>
    </Card>
  );
}
