import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { listMyNotifications, type NotificationCategory } from '@/lib/api/notifications';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { Tabs } from '@/components/ui/Tabs';
import { notificationLabel } from '@/lib/notificationLabel';

const PAGE_SIZE = 20;
const FILTERS = ['ALL', 'BUS', 'ATTENDANCE', 'PAYMENTS'] as const satisfies readonly ('ALL' | NotificationCategory)[];
type Filter = (typeof FILTERS)[number];

export function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN';
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState<Filter>('ALL');

  // Distinct key from the dashboard's own "recent glance" query against this same endpoint -
  // different page/size args must not share a cache entry.
  const { data: pageData, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-notifications', 'history', filter, page],
    queryFn: () => listMyNotifications(page, PAGE_SIZE, filter === 'ALL' ? undefined : filter),
  });
  const notifications = pageData?.content;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900">{t('notifications.title')}</h1>
      <Tabs
        className="w-fit"
        label={t('parentApp.notificationFilter.label')}
        value={filter}
        onChange={(id) => {
          setFilter(id as Filter);
          setPage(0);
        }}
        tabs={FILTERS.map((id) => ({ id, label: t(`parentApp.notificationFilter.${id}`) }))}
      />
      <Card>
        <CardHeader>
          <CardTitle>{t('parentApp.notificationsHistory')}</CardTitle>
        </CardHeader>
        <CardBody>
          {isLoading && <SkeletonTable rows={6} columns={2} />}
          {isError && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-alert-700">{t('parentApp.notificationsFailed')}</p>
              <Button size="sm" variant="secondary" onClick={() => void refetch()}>
                {t('common.retry')}
              </Button>
            </div>
          )}
          <ul className="divide-y divide-slate-100">
            {notifications?.map((n) => (
              <li key={n.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-900">
                    {notificationLabel(t, n.templateKey)}
                  </p>
                  <p className="text-sm text-slate-500">
                    {t(`parentApp.channel.${n.channel}`, { defaultValue: n.channel })} &middot; {new Date(n.createdAt).toLocaleString(locale)}
                  </p>
                </div>
                <Badge tone={n.status === 'SENT' ? 'success' : n.status === 'FAILED' ? 'danger' : 'neutral'}>
                  {t(`parentApp.notificationStatus.${n.status}`, { defaultValue: n.status.replace(/_/g, ' ').toLowerCase() })}
                </Badge>
              </li>
            ))}
            {notifications?.length === 0 && <p className="py-3 text-sm text-slate-500">{t(filter === 'ALL' ? 'parentApp.noNotifications' : 'parentApp.noNotificationsInFilter')}</p>}
          </ul>
          {pageData && (
            <Pagination
              className="mt-4"
              page={page}
              totalPages={pageData.totalPages}
              totalElements={pageData.totalElements}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
