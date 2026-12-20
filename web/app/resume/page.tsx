'use client';

import { useEffect, useState } from 'react';
import FileUpload from '@/components/file-upload';
import PreferencesChat from '@/components/preferences-chat';
import ProfileReview from '@/components/profile-review';
import MatchResults from '@/components/match-results';
import { ApiError, submitProfile } from '@/lib/api';
import type { ExtractedProfile, Preferences, SubmitProfilePayload } from '@/lib/types';

type FlowState =
  | { phase: 'upload' }
  | { phase: 'preferences'; sessionId: string; profile: ExtractedProfile }
  | {
      // Results keep the profile so the applicant can go back and edit it.
      phase: 'review' | 'matches';
      sessionId: string;
      profile: ExtractedProfile;
      preferences: Preferences;
    };

const PHASES = [
  {
    id: 'upload',
    step: 'Upload',
    title: 'Upload your résumé',
    intro: 'We turn it into a profile that you can check before anything is matched.',
  },
  {
    id: 'preferences',
    step: 'Preferences',
    title: 'What matters to you',
    intro: 'Four optional questions. Your answers affect ranking but never remove a program.',
  },
  {
    id: 'review',
    step: 'Review',
    title: 'Check your profile',
    intro: 'Correct anything we misread. Matching uses only what is on this page.',
  },
  { id: 'matches', step: 'Matches', title: 'Program matches', intro: undefined },
] as const;

export default function ResumePage() {
  const [flow, setFlow] = useState<FlowState>({ phase: 'upload' });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const current = PHASES.findIndex(({ id }) => id === flow.phase);
  const { title, intro } = PHASES[current];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [flow.phase]);

  async function handleSubmit(payload: SubmitProfilePayload) {
    setSubmitting(true);
    setSubmitError(undefined);
    try {
      await submitProfile(payload);
      const { session_id: sessionId, preferences, ...profile } = payload;
      setFlow({ phase: 'matches', sessionId, profile, preferences });
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? `Your profile was not saved (${err.status}): ${err.message}`
          : 'Your profile was not saved. Check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className='mx-auto w-full max-w-4xl px-6 pb-24 pt-8'>
      <ol aria-label='Progress' className='flex flex-wrap gap-x-6 gap-y-2 text-sm'>
        {PHASES.map(({ id, step }, i) => (
          <li
            key={id}
            aria-current={i === current ? 'step' : undefined}
            className={
              i === current
                ? 'border-b-2 border-accent pb-1 font-medium text-accent'
                : `pb-1 ${i < current ? 'text-ink' : 'text-muted'}`
            }
          >
            {step}
            {i < current && <span className='sr-only'> (done)</span>}
          </li>
        ))}
      </ol>

      <header className='mb-10 mt-12 max-w-2xl'>
        <h1 className='text-4xl leading-tight tracking-tight sm:text-5xl'>{title}</h1>
        {intro && <p className='mt-3 text-lg leading-relaxed text-muted'>{intro}</p>}
      </header>

      {flow.phase === 'upload' && (
        <FileUpload
          onSuccess={(sessionId, profile) =>
            setFlow({ phase: 'preferences', sessionId, profile })
          }
        />
      )}

      {flow.phase === 'preferences' && (
        <PreferencesChat
          onComplete={(preferences) => setFlow({ ...flow, phase: 'review', preferences })}
        />
      )}

      {flow.phase === 'review' && (
        <ProfileReview
          sessionId={flow.sessionId}
          initialProfile={flow.profile}
          initialPreferences={flow.preferences}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitError={submitError}
        />
      )}

      {flow.phase === 'matches' && (
        <MatchResults
          sessionId={flow.sessionId}
          onEditProfile={() => setFlow({ ...flow, phase: 'review' })}
        />
      )}
    </main>
  );
}
