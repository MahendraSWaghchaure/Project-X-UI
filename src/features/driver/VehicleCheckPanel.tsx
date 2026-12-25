import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ClipboardCheck } from 'lucide-react';
import { toast } from '@/lib/toastStore';
import { getTripVehicleCheck, submitVehicleCheck } from '@/lib/api/vehicleChecks';
import { backendErrorMessage } from '@/lib/errorMessage';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import { VEHICLE_CHECK_ITEMS, type VehicleCheckItem } from '@/types/vehicleCheck';

type Answers = Partial<Record<VehicleCheckItem, boolean>>;

/** Every item answered, and a note whenever one failed - the same rules the server enforces. */
export function vehicleCheckProblem(answers: Answers, notes: string): 'incomplete' | 'notesRequired' | null {
  if (VEHICLE_CHECK_ITEMS.some((item) => answers[item] === undefined)) return 'incomplete';
  if (VEHICLE_CHECK_ITEMS.some((item) => answers[item] === false) && notes.trim() === '') return 'notesRequired';
  return null;
}

/** The driver's pre-trip checklist for one trip's vehicle: a summary once done, the form while doing it. */
export function VehicleCheckPanel({ tripId }: { tripId: number }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN';
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [notes, setNotes] = useState('');

  const { data: check, isPending } = useQuery({
    queryKey: ['vehicle-check', tripId],
    queryFn: () => getTripVehicleCheck(tripId),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      submitVehicleCheck(tripId, {
        items: VEHICLE_CHECK_ITEMS.map((item) => ({ item, passed: answers[item] === true })),
        notes: notes.trim() || undefined,
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(['vehicle-check', tripId], saved);
      setEditing(false);
      toast.success(t('vehicleCheck.saved'));
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('vehicleCheck.saveFailed'))),
  });

  const openForm = () => {
    setAnswers(
      check ? Object.fromEntries(VEHICLE_CHECK_ITEMS.map((item) => [item, !check.failedItems.includes(item)])) : {},
    );
    setNotes(check?.notes ?? '');
    setEditing(true);
  };

  if (isPending) return <Skeleton className="h-14 rounded-lg" />;

  if (!editing) {
    const time = check ? new Date(check.checkedAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) : '';
    return (
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3',
          !check && 'border-amber-200 bg-amber-50',
          check && !check.allPassed && 'border-red-200 bg-red-50',
          check?.allPassed && 'border-green-200 bg-green-50',
        )}
      >
        <div className="flex min-w-0 items-start gap-3">
          <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">{t('vehicleCheck.title')}</p>
            <p className="text-sm text-slate-700">
              {!check && t('vehicleCheck.prompt')}
              {check?.allPassed && t('vehicleCheck.allPassed', { time })}
              {check && !check.allPassed && t('vehicleCheck.problems', { count: check.failedItems.length, time })}
            </p>
            {check && !check.allPassed && (
              <p className="text-sm text-red-800">
                {check.failedItems.map((item) => t(`vehicleCheck.items.${item}`)).join(', ')}
              </p>
            )}
          </div>
        </div>
        <Button size="sm" variant={check ? 'secondary' : 'primary'} onClick={openForm}>
          {check ? t('vehicleCheck.redo') : t('vehicleCheck.start')}
        </Button>
      </div>
    );
  }

  const problem = vehicleCheckProblem(answers, notes);
  const anyFailed = VEHICLE_CHECK_ITEMS.some((item) => answers[item] === false);

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!problem) saveMutation.mutate();
      }}
    >
      <p className="font-semibold text-slate-900">{t('vehicleCheck.title')}</p>
      <ul className="flex flex-col divide-y divide-slate-100">
        {VEHICLE_CHECK_ITEMS.map((item) => {
          const label = t(`vehicleCheck.items.${item}`);
          return (
            <li key={item} className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm font-medium text-slate-800">{label}</span>
              <div role="group" aria-label={t('vehicleCheck.itemGroup', { item: label })} className="flex gap-2">
                <AnswerButton pressed={answers[item] === true} tone="pass" onClick={() => setAnswers((a) => ({ ...a, [item]: true }))}>
                  {t('vehicleCheck.pass')}
                </AnswerButton>
                <AnswerButton pressed={answers[item] === false} tone="fail" onClick={() => setAnswers((a) => ({ ...a, [item]: false }))}>
                  {t('vehicleCheck.fail')}
                </AnswerButton>
              </div>
            </li>
          );
        })}
      </ul>
      {anyFailed && (
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t('vehicleCheck.notes')}
          <Textarea value={notes} maxLength={500} rows={3} onChange={(e) => setNotes(e.target.value)} />
          <span className={cn('text-xs', problem === 'notesRequired' ? 'text-red-700' : 'text-slate-500')}>
            {problem === 'notesRequired' ? t('vehicleCheck.notesRequired') : t('vehicleCheck.notesHint')}
          </span>
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
          {t('vehicleCheck.cancel')}
        </Button>
        <Button type="submit" disabled={problem !== null} isLoading={saveMutation.isPending}>
          {t('vehicleCheck.save')}
        </Button>
      </div>
    </form>
  );
}

function AnswerButton({
  pressed,
  tone,
  onClick,
  children,
}: {
  pressed: boolean;
  tone: 'pass' | 'fail';
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'h-11 min-w-16 rounded-lg border px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
        !pressed && 'border-slate-300 bg-white text-slate-700',
        pressed && tone === 'pass' && 'border-green-600 bg-green-600 text-white',
        pressed && tone === 'fail' && 'border-red-600 bg-red-600 text-white',
      )}
    >
      {children}
    </button>
  );
}

/** Small chip for school-admin lists: today's check result for a vehicle. */
export function VehicleCheckChip({ allPassed }: { allPassed: boolean | undefined }) {
  const { t } = useTranslation();
  if (allPassed === undefined) return <Badge tone="neutral">{t('vehicleCheck.notDoneChip')}</Badge>;
  return allPassed ? <Badge tone="success">{t('vehicleCheck.passedChip')}</Badge> : <Badge tone="danger">{t('vehicleCheck.failedChip')}</Badge>;
}
