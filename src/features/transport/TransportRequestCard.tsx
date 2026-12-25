import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { formatDate, useIntlLocale } from '@/lib/format';
import type { TransportRequest, TransportRequestStatus } from '@/types/transport';

const STATUS_TONE: Record<TransportRequestStatus, BadgeTone> = {
  NEEDS_ROUTE: 'warning',
  PENDING_PLATFORM: 'warning',
  PENDING_SCHOOL: 'info',
  APPROVED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
};

export function TransportStatusBadge({ status, label }: { status: TransportRequestStatus; label?: string }) {
  const { t } = useTranslation();
  return <Badge tone={STATUS_TONE[status]}>{label ?? t(`transportRequest.status.${status}`)}</Badge>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-900">{children || '—'}</dd>
    </div>
  );
}

interface TransportRequestCardProps {
  request: TransportRequest;
  showSchool?: boolean;
  /** Buttons for whoever is looking at it. */
  actions?: ReactNode;
}

/** One bus request: who, which bus and driver, and whether the safety checks allow it. */
export function TransportRequestCard({ request, showSchool, actions }: TransportRequestCardProps) {
  const { t } = useTranslation();
  const locale = useIntlLocale();
  const checked = request.status === 'PENDING_PLATFORM' || request.status === 'PENDING_SCHOOL';
  const expiry = (date: string | null) => (date ? ` · ${t('transportRequest.validUntil', { date: formatDate(date, locale) })}` : '');

  return (
    <Card>
      <CardBody className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900">{request.studentName}</h2>
            <p className="text-sm text-slate-500">
              {[request.classroomName, showSchool ? request.schoolName : null].filter(Boolean).join(' · ')}
            </p>
          </div>
          <TransportStatusBadge status={request.status} />
        </div>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t('transportRequest.route')}>
            {request.routeName}
            {request.stopName && ` · ${request.stopName}`}
          </Field>
          <Field label={t('transportRequest.bus')}>
            {request.vehicleRegistrationNumber && request.vehicleRegistrationNumber + expiry(request.inspectionValidUntil)}
          </Field>
          <Field label={t('transportRequest.driver')}>
            {request.driverName && request.driverName + expiry(request.driverLicenseExpiry)}
          </Field>
          <Field label={t('transportRequest.parent')}>
            {request.guardianName}
            <span className="block text-slate-500">{request.guardianEmail}</span>
          </Field>
        </dl>
        {request.source === 'PARENT' && (
          <p className="break-words text-sm text-slate-700">
            {t('transportRequest.fromParent')}
            {request.homeAddress && <span className="block">{t('transportRequest.home', { address: request.homeAddress })}</span>}
            {request.parentNote && <span className="block">{t('transportRequest.note', { note: request.parentNote })}</span>}
          </p>
        )}
        {checked &&
          (request.blockers.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-safe-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t('transportRequest.checksPassed')}
            </p>
          ) : (
            <ul aria-label={t('transportRequest.toFix')} className="flex flex-col gap-1.5">
              {request.blockers.map((blocker) => (
                <li key={blocker} className="flex items-center gap-2 text-sm text-slate-700">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  {t(`transportRequest.blocker.${blocker}`)}
                </li>
              ))}
            </ul>
          ))}
        {request.rejectionReason && (
          <p className="text-sm text-slate-700">{t('transportRequest.rejectedBecause', { reason: request.rejectionReason })}</p>
        )}
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </CardBody>
    </Card>
  );
}
