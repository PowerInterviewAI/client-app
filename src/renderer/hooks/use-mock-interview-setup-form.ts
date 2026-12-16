import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { useAppState } from '@/hooks/use-app-state';
import { useT } from '@/i18n';
import { canStartSession } from '@/lib/credit-gate';
import { errorText } from '@/lib/error-text';
import { getElectron } from '@/lib/utils';
import type { MockInterviewSetup } from '@/types/mock-interview';
import { MockDifficulty, MockSeniority } from '@/types/mock-interview';

/**
 * State and validation for configuring and starting a mock interview, held apart from
 * `MockInterviewSetupDialog` so how the form behaves does not depend on where it is presented.
 *
 * Holds only what is per-session: seniority, question count and difficulty. The interview
 * language is not among them - it is one stored setting the live assistant reads too, edited in
 * the dialog through the shared `LanguageField` rather than copied into this form.
 *
 * Deliberately asks for nothing the account already has. `checkCanStart` reads
 * `interviewConfig.fullName`/`hasProfileData` off the shared account state the live assistant
 * already uses - a mock session is scored against the same profile and job context, not a copy
 * gathered here, so there is nothing to duplicate and nothing that can drift out of sync with it.
 */
export function useMockInterviewSetupForm(onStart: (setup: MockInterviewSetup) => Promise<void>) {
  const t = useT();
  const navigate = useNavigate();
  const { appState } = useAppState();

  const [seniority, setSeniority] = useState<MockSeniority>(MockSeniority.Mid);
  const [difficulty, setDifficulty] = useState<MockDifficulty>(MockDifficulty.Standard);
  const [questionCount, setQuestionCount] = useState(8);
  const [starting, setStarting] = useState(false);
  const [contextReminderOpen, setContextReminderOpen] = useState(false);

  const credits = appState?.credits;
  const creditsPerMinute = appState?.creditsPerMinute;
  const subscribed = appState?.subscribed === true;

  const checkCanStart = (): boolean => {
    if (!appState?.interviewConfigLoaded) {
      toast.error(t.controlPanel.checks.configUnavailable);
      void getElectron()?.account?.refresh();
      return false;
    }
    if (!appState?.interviewConfig?.fullName) {
      toast.error(t.controlPanel.checks.nameMissing);
      navigate('/account');
      return false;
    }
    if (!appState?.interviewConfig?.hasProfileData) {
      toast.error(t.controlPanel.checks.profileMissing);
      navigate('/account');
      return false;
    }
    // No microphone check here: the microphone check that follows has a picker, falls back to the
    // system default when the saved device is not connected, and says when there is none.
    // Last of the checks, and the only one with somewhere to send the user. Any length may be
    // chosen: a free session spends free time by the minute and ends at zero with its report, so
    // the setup screen says how far that goes rather than refusing a length.
    if (!canStartSession(credits, creditsPerMinute, subscribed)) {
      toast.error(t.creditGate.tooLow, {
        description: t.creditGate.tooLowHint,
        action: { label: t.creditGate.subscribe, onClick: () => navigate('/payment') },
      });
      return false;
    }
    return true;
  };

  const start = async () => {
    setStarting(true);
    try {
      // Empty rather than absent, and never collected: the account's job context already
      // names the role, a backend that knows that frames the interview from it, and one that
      // predates the change still requires the field - where omitting it is a 422 on every
      // question rather than a degraded prompt. See `MockInterviewSetup.role`.
      await onStart({
        role: '',
        seniority,
        difficulty,
        question_count: questionCount,
      });
    } catch (error) {
      console.error('Failed to start mock interview:', error);
      toast.error(errorText(error, t.mock.session.startFailed));
    } finally {
      setStarting(false);
    }
  };

  const handleStartClick = () => {
    if (!checkCanStart()) return;
    // The questions and the scoring are framed by the account's job context, which may still
    // describe the last application rather than this one.
    setContextReminderOpen(true);
  };

  const confirmContext = () => void start();

  const editContext = () => navigate('/account');

  return {
    seniority,
    setSeniority,
    difficulty,
    setDifficulty,
    questionCount,
    setQuestionCount,
    credits,
    creditsPerMinute,
    subscribed,
    starting,
    hasContext: appState?.interviewConfig?.hasContextData ?? false,
    contextReminderOpen,
    setContextReminderOpen,
    confirmContext,
    editContext,
    handleStartClick,
  };
}

export type MockInterviewSetupForm = ReturnType<typeof useMockInterviewSetupForm>;
