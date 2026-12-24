import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import type { AttendanceHistory, AttendanceStatus } from '@/types/attendance';

const DOT: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-safe-500',
  LATE: 'bg-pending-500',
  ABSENT: 'bg-alert-500',
};

/** Attendance totals plus a day-by-day strip (newest first). Shared by the staff student page and the parent School page. */
export function AttendanceHistoryView({ history }: { history: AttendanceHistory }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN';
  const day = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  const range = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const fmt = (iso: string) => day.format(new Date(`${iso}T00:00:00`));

  const stats = [
    { label: t('attendanceHistory.present'), value: history.present, tone: 'text-safe-700' },
    { label: t('attendanceHistory.late'), value: history.late, tone: 'text-pending-700' },
    { label: t('attendanceHistory.absent'), value: history.absent, tone: 'text-alert-700' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <div className="font-display text-3xl font-bold text-ink">
            {history.attendancePercent == null ? '—' : `${history.attendancePercent}%`}
          </div>
          <div className="text-xs text-slate-500">
            {t('attendanceHistory.rangeLabel', {
              from: range.format(new Date(`${history.from}T00:00:00`)),
              to: range.format(new Date(`${history.to}T00:00:00`)),
            })}
          </div>
        </div>
        {stats.map((s) => (
          <div key={s.label}>
            <div className={cn('text-xl font-semibold', s.tone)}>{s.value}</div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {history.days.length === 0 ? (
        <p className="text-sm text-slate-500">{t('attendanceHistory.noneMarked')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label={t('attendanceHistory.dayByDay')}>
          {history.days.map((d) => (
            <li
              key={d.date}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-surface px-2.5 py-1 text-xs text-slate-700"
            >
              <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', DOT[d.status])} />
              {fmt(d.date)} · {t(`attendanceHistory.status.${d.status}`)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
