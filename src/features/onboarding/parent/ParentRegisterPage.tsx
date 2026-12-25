import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MatchedStudent, SchoolDirectoryEntry } from '@/types/registration';
import { OnboardingLayout } from '../OnboardingLayout';
import { AskSchoolStep } from './AskSchoolStep';
import { CodeStep } from './CodeStep';
import { DetailsStep } from './DetailsStep';
import { FindChildStep } from './FindChildStep';

type Step =
  | { name: 'find' }
  | { name: 'code'; token: string }
  | { name: 'details'; token: string; students: MatchedStudent[] }
  | { name: 'ask' };

/**
 * A parent signs up by themselves: school and mobile number, the code sent to the number on the school's record, then an
 * account and a bus request. No child is named on screen until the code has been confirmed.
 */
export function ParentRegisterPage() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>({ name: 'find' });
  const [school, setSchool] = useState<SchoolDirectoryEntry | null>(null);
  const [phone, setPhone] = useState('');
  const restart = () => setStep({ name: 'find' });
  const ask = () => setStep({ name: 'ask' });

  return (
    <OnboardingLayout
      title={t(`onboarding.parent.${step.name}.title`)}
      subtitle={t(`onboarding.parent.${step.name}.subtitle`, { phone, school: school?.name })}
      backTo={step.name === 'find' ? '/register' : undefined}
      onBack={step.name === 'find' ? undefined : restart}
    >
      {step.name === 'find' && (
        <FindChildStep
          school={school}
          onSchoolChange={setSchool}
          phone={phone}
          onPhoneChange={setPhone}
          onSent={(token) => setStep({ name: 'code', token })}
        />
      )}
      {step.name === 'code' && school && (
        <CodeStep
          key={step.token}
          token={step.token}
          schoolId={school.id}
          phone={phone}
          onResent={(token) => setStep({ name: 'code', token })}
          onVerified={(students) => setStep({ name: 'details', token: step.token, students })}
          onAskSchool={ask}
        />
      )}
      {step.name === 'details' && <DetailsStep token={step.token} students={step.students} onRestart={restart} />}
      {step.name === 'ask' && school && <AskSchoolStep school={school} phone={phone} />}
    </OnboardingLayout>
  );
}
