import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, GraduationCap, MessageSquare, Users } from 'lucide-react';
import { listMyChildren } from '@/lib/api/children';
import { getChildSchoolRecord } from '@/lib/api/attendance';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Select } from '@/components/ui/Select';
import { SkeletonCards, SkeletonText } from '@/components/ui/Skeleton';
import { AttendanceHistoryView } from '@/components/attendance/AttendanceHistoryView';

const RANGES = [30, 90, 365] as const;

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

/** Parent view of a child's school life: attendance, marks and the teacher comments shared with parents. Read-only. */
export function SchoolRecordPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN';
  const dateFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [rangeDays, setRangeDays] = useState<(typeof RANGES)[number]>(30);

  const { data: children, isLoading: childrenLoading } = useQuery({ queryKey: ['my-children'], queryFn: listMyChildren });
  const childId = selectedId ?? children?.[0]?.id ?? null;

  const { data: record, isLoading } = useQuery({
    queryKey: ['child-school-record', childId, rangeDays],
    queryFn: () => getChildSchoolRecord(childId!, isoDaysAgo(rangeDays - 1)),
    enabled: childId != null,
  });

  if (childrenLoading) return <SkeletonCards count={3} />;
  if (!children || children.length === 0) {
    return (
      <Card>
        <EmptyState icon={Users} title={t('schoolRecord.noChildrenTitle')} description={t('schoolRecord.noChildrenBody')} />
      </Card>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('schoolRecord.title')}</h1>
          {record?.linked && (
            <p className="text-sm text-slate-500">
              {record.studentName}
              {record.classroomName && ` · ${record.classroomName}${record.section ? ` ${record.section}` : ''}`}
            </p>
          )}
        </div>
        {children.length > 1 && (
          <Select
            aria-label={t('schoolRecord.child')}
            value={childId ?? ''}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="min-w-[14rem]"
          >
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName}
              </option>
            ))}
          </Select>
        )}
      </div>

      {isLoading && <SkeletonCards count={3} />}

      {record && !record.linked && (
        <Card>
          <EmptyState icon={GraduationCap} title={t('schoolRecord.notLinkedTitle')} description={t('schoolRecord.notLinkedBody')} />
        </Card>
      )}

      {record?.linked && (
        <>
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>{t('schoolRecord.attendance')}</CardTitle>
              <div role="group" aria-label={t('schoolRecord.range')} className="flex gap-1 rounded-lg bg-slate-100 p-1">
                {RANGES.map((days) => (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={rangeDays === days}
                    onClick={() => setRangeDays(days)}
                    className={
                      rangeDays === days
                        ? 'min-h-8 rounded-md bg-surface px-3 text-xs font-semibold text-ink shadow-sm'
                        : 'min-h-8 rounded-md px-3 text-xs font-semibold text-slate-500 hover:text-slate-800'
                    }
                  >
                    {t('schoolRecord.lastDays', { count: days })}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardBody>{record.attendance ? <AttendanceHistoryView history={record.attendance} /> : <SkeletonText lines={2} />}</CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('schoolRecord.marks')}</CardTitle>
            </CardHeader>
            <CardBody>
              {record.assessments.length === 0 ? (
                <EmptyState icon={BookOpen} title={t('schoolRecord.noMarksTitle')} description={t('schoolRecord.noMarksBody')} />
              ) : (
                <div className="overflow-x-auto" data-no-pull-refresh>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                        <th className="py-2 pr-3 font-semibold">{t('schoolRecord.exam')}</th>
                        <th className="py-2 pr-3 font-semibold">{t('schoolRecord.subject')}</th>
                        <th className="py-2 pr-3 text-right font-semibold">{t('schoolRecord.score')}</th>
                        <th className="py-2 text-right font-semibold">{t('schoolRecord.date')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record.assessments.map((a) => {
                        const pct = Math.round((Number(a.marksObtained) / Number(a.maxMarks)) * 100);
                        return (
                          <tr key={a.id} className="border-b border-slate-100 last:border-0">
                            <td className="py-2.5 pr-3 font-medium text-ink">{a.examName}</td>
                            <td className="py-2.5 pr-3 text-slate-600">{a.subject}</td>
                            <td className="py-2.5 pr-3 text-right tabular-nums">
                              {Number(a.marksObtained)}/{Number(a.maxMarks)} <span className="text-slate-500">({pct}%)</span>
                            </td>
                            <td className="py-2.5 text-right text-slate-500">{dateFmt.format(new Date(`${a.examDate}T00:00:00`))}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('schoolRecord.comments')}</CardTitle>
            </CardHeader>
            <CardBody>
              {record.comments.length === 0 ? (
                <EmptyState icon={MessageSquare} title={t('schoolRecord.noCommentsTitle')} description={t('schoolRecord.noCommentsBody')} />
              ) : (
                <ul className="flex flex-col gap-3">
                  {record.comments.map((c) => (
                    <li key={c.id} className="rounded-xl border border-slate-200 bg-surface p-3">
                      <p className="whitespace-pre-line text-sm text-ink">{c.text}</p>
                      <p className="mt-1.5 text-xs text-slate-500">{dateFmt.format(new Date(c.createdAt))}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
