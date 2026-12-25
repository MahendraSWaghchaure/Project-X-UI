import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { recordVehicleInspection } from '@/lib/api/transport';
import { todayIst } from '@/lib/dates';
import { backendErrorMessage } from '@/lib/errorMessage';
import { toast } from '@/lib/toastStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';

interface InspectionModalProps {
  vehicleId: number;
  registrationNumber: string;
  onClose: () => void;
  onSaved: () => void;
}

/** Platform admin records the result of inspecting a bus and its papers. Mount it only while it is open. */
export function InspectionModal({ vehicleId, registrationNumber, onClose, onSaved }: InspectionModalProps) {
  const { t } = useTranslation();
  const today = todayIst();
  const [passed, setPassed] = useState(true);
  const [documentsVerified, setDocumentsVerified] = useState(false);
  const [inspectedOn, setInspectedOn] = useState(today);
  const [validUntil, setValidUntil] = useState('');
  const [notes, setNotes] = useState('');
  const complete = inspectedOn !== '' && (passed ? documentsVerified && validUntil !== '' : notes.trim() !== '');

  const mutation = useMutation({
    mutationFn: () =>
      recordVehicleInspection(vehicleId, {
        passed,
        documentsVerified,
        inspectedOn,
        validUntil: passed ? validUntil : undefined,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success(t('transportRequest.inspection.saved'));
      onSaved();
    },
    onError: (error) => toast.error(backendErrorMessage(error, t('transportRequest.inspection.failed'))),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={t('transportRequest.inspection.title', { number: registrationNumber })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button disabled={!complete} isLoading={mutation.isPending} onClick={() => mutation.mutate()}>
            {t('transportRequest.inspection.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Select
          className="w-full"
          label={t('transportRequest.inspection.result')}
          value={passed ? 'pass' : 'fail'}
          onChange={(e) => setPassed(e.target.value === 'pass')}
        >
          <option value="pass">{t('transportRequest.inspection.pass')}</option>
          <option value="fail">{t('transportRequest.inspection.fail')}</option>
        </Select>
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0"
            checked={documentsVerified}
            onChange={(e) => setDocumentsVerified(e.target.checked)}
          />
          {t('transportRequest.inspection.documents')}
        </label>
        <Input
          label={t('transportRequest.inspection.inspectedOn')}
          type="date"
          max={today}
          required
          value={inspectedOn}
          onChange={(e) => setInspectedOn(e.target.value)}
        />
        {passed && (
          <Input
            label={t('transportRequest.inspection.validUntil')}
            type="date"
            min={today}
            required
            hint={t('transportRequest.inspection.validUntilHint')}
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
          />
        )}
        <Textarea
          label={t('transportRequest.inspection.notes')}
          required={!passed}
          maxLength={500}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
    </Modal>
  );
}
