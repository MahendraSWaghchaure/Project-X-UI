import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';

interface ReasonModalProps {
  title: string;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

/** Asks why a request is being rejected. Mount it only while it is open, so each use starts empty. */
export function ReasonModal({ title, isPending, onClose, onSubmit }: ReasonModalProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" disabled={!reason.trim()} isLoading={isPending} onClick={() => onSubmit(reason.trim())}>
            {t('transportRequest.reject')}
          </Button>
        </>
      }
    >
      <Textarea
        label={t('transportRequest.reason')}
        required
        maxLength={500}
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
    </Modal>
  );
}
