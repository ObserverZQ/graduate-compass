'use client';

import { useState } from 'react';
import type { Preferences } from '@/lib/types';

export const STEPS = [
  {
    id: 'locations',
    label: 'Location',
    question: 'Where would you like to study?',
    type: 'multi' as const,
    options: ['USA', 'Europe', 'Singapore', 'Australia', 'Canada', 'Other'],
  },
  {
    id: 'climate',
    label: 'Climate',
    question: 'What kind of climate do you prefer?',
    type: 'single' as const,
    options: ['Warm', 'Cold', 'Mild', 'No preference'],
  },
  {
    id: 'budget',
    label: 'Budget',
    question: 'What is your annual tuition budget?',
    type: 'single' as const,
    options: ['< $20k / yr', '$20–40k / yr', '$40k+ / yr', 'No limit'],
  },
  {
    id: 'careerGoal',
    label: 'Goal',
    question: 'What is your main goal after graduation?',
    type: 'single' as const,
    options: ['PhD / research', 'Industry job', 'Not sure yet'],
  },
];

/** Return the answers after one option is chosen or, for multi-select, toggled. */
export function togglePreference(
  preferences: Preferences,
  step: (typeof STEPS)[number],
  option: string,
): Preferences {
  if (step.type === 'single') return { ...preferences, [step.id]: option };
  const current = (preferences[step.id] as string[] | undefined) ?? [];
  return {
    ...preferences,
    [step.id]: current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option],
  };
}

export function PreferenceQuestion({
  step,
  preferences,
  onChange,
}: {
  step: (typeof STEPS)[number];
  preferences: Preferences;
  onChange: (preferences: Preferences) => void;
}) {
  const selected = [preferences[step.id] ?? []].flat();
  return (
    <fieldset>
      <legend className='font-serif text-xl'>
        {step.question}
        {step.type === 'multi' && (
          <span className='ml-2 font-sans text-sm text-muted'>Choose any that apply</span>
        )}
      </legend>
      <div className='mt-3 flex flex-wrap gap-2'>
        {step.options.map((option) => (
          <button
            key={option}
            type='button'
            aria-pressed={selected.includes(option)}
            onClick={() => onChange(togglePreference(preferences, step, option))}
            className='chip'
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Ask one question at a time; answered questions stay visible above. */
export default function PreferencesChat({
  onComplete,
}: {
  onComplete: (preferences: Preferences) => void;
}) {
  const [current, setCurrent] = useState(0);
  const [preferences, setPreferences] = useState<Preferences>({});
  const step = STEPS[current];
  const answered = [preferences[step.id] ?? []].flat().length > 0;

  function advance(next: Preferences) {
    setPreferences(next);
    if (current + 1 < STEPS.length) setCurrent(current + 1);
    else onComplete(next);
  }

  return (
    <div>
      {current > 0 && (
        <dl className='mb-10 border-t border-rule'>
          {STEPS.slice(0, current).map(({ id, label }) => (
            <div
              key={id}
              className='grid grid-cols-[7rem_minmax(0,1fr)] border-b border-rule py-3 text-sm'
            >
              <dt className='text-muted'>{label}</dt>
              <dd>{[preferences[id] ?? []].flat().join(', ') || 'Skipped'}</dd>
            </div>
          ))}
        </dl>
      )}

      <PreferenceQuestion
        key={step.id}
        step={step}
        preferences={preferences}
        onChange={setPreferences}
      />

      <div className='mt-8 flex flex-wrap items-center gap-x-6 gap-y-3'>
        <button
          type='button'
          onClick={() => advance(preferences)}
          disabled={!answered}
          className='btn'
        >
          Continue
        </button>
        <button
          type='button'
          onClick={() => {
            const rest = { ...preferences };
            delete rest[step.id];
            advance(rest);
          }}
          className='link'
        >
          Skip
        </button>
        {current === 0 && (
          <button type='button' onClick={() => onComplete({})} className='link'>
            Skip all questions
          </button>
        )}
      </div>
    </div>
  );
}
