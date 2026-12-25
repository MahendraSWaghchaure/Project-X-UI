import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Bus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs } from '@/components/ui/Tabs';
import type { PageResponse } from '@/types/api';
import type { TransportRequest, TransportRequestStatus } from '@/types/transport';
import { TransportRequestCard } from './TransportRequestCard';

const PAGE_SIZE = 20;

export const TRANSPORT_REQUESTS_KEY = 'transport-requests';

interface TransportRequestListProps {
  /** Tabs in order; the first is the one this person has to act on. */
  statuses: TransportRequestStatus[];
  /** Part of the query key, so two schools never share a cached list. */
  scope: string | number;
  fetchPage: (params: { status: TransportRequestStatus; page: number; size: number }) => Promise<PageResponse<TransportRequest>>;
  showSchool?: boolean;
  renderActions: (request: TransportRequest) => ReactNode;
}

export function TransportRequestList({ statuses, scope, fetchPage, showSchool, renderActions }: TransportRequestListProps) {
  const { t } = useTranslation();
  const [status, setStatus] = useState(statuses[0]);
  const [page, setPage] = useState(0);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [TRANSPORT_REQUESTS_KEY, scope, status, page],
    queryFn: () => fetchPage({ status, page, size: PAGE_SIZE }),
  });

  return (
    <>
      <Tabs
        className="max-w-full overflow-x-auto"
        label={t('transportRequest.filter')}
        value={status}
        onChange={(id) => {
          setStatus(id as TransportRequestStatus);
          setPage(0);
        }}
        tabs={statuses.map((s) => ({ id: s, label: t(`transportRequest.status.${s}`) }))}
      />
      {isLoading && <Skeleton className="h-48 w-full" />}
      {isError && (
        <Card>
          <EmptyState
            icon={Bus}
            title={t('transportRequest.loadFailed')}
            action={<Button onClick={() => void refetch()}>{t('transportRequest.tryAgain')}</Button>}
          />
        </Card>
      )}
      {data?.content.length === 0 && (
        <Card>
          <EmptyState icon={Bus} title={t('transportRequest.empty')} />
        </Card>
      )}
      {data?.content.map((request) => (
        <TransportRequestCard key={request.id} request={request} showSchool={showSchool} actions={renderActions(request)} />
      ))}
      <Pagination
        page={data?.page ?? 0}
        totalPages={data?.totalPages ?? 0}
        totalElements={data?.totalElements}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </>
  );
}
