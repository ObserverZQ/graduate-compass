'use client';

import { useState } from 'react';
import { PreferenceQuestion, STEPS } from '@/components/preferences-chat';
import type { ExtractedProfile, Preferences, SubmitProfilePayload } from '@/lib/types';

interface ProfileReviewProps {
  sessionId: string;
  initialProfile: ExtractedProfile;
  initialPreferences: Preferences;
  onSubmit: (payload: SubmitProfilePayload) => Promise<void>;
  submitting: boolean;
  submitError?: string;
}

type NumberKey = 'gpa' | 'gpa_base' | 'toefl_scale_120' | 'toefl_scale_6' | 'ielts';

const DATES = [
  { key: 'start_date', label: 'Start date' },
  { key: 'end_date', label: 'End date' },
] as const;

function numOrNull(value: string): number | null {
  if (value.trim() === '') return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export default function ProfileReview({
  sessionId,
  initialProfile,
  initialPreferences,
  onSubmit,
  submitting,
  submitError,
}: ProfileReviewProps) {
  const [profile, setProfile] = useState<ExtractedProfile>(initialProfile);
  const [preferences, setPreferences] = useState<Preferences>(initialPreferences);
  const [targetDegreesText, setTargetDegreesText] = useState(
    initialProfile.target_degrees.join(', '),
  );

  function update(changes: Partial<ExtractedProfile>) {
    setProfile((prev) => ({ ...prev, ...changes }));
  }

  function numberField(key: NumberKey, label: string) {
    return (
      <Field
        label={label}
        type='number'
        value={profile[key]}
        onChange={(value) => update({ [key]: numOrNull(value) })}
      />
    );
  }

  function handleSubmit() {
    void onSubmit({
      ...profile,
      session_id: sessionId,
      target_degrees: targetDegreesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      preferences,
    });
  }

  return (
    <div>
      <Section title='Applicant'>
        <div className='grid gap-4 sm:grid-cols-2'>
          <Field
            label='Name'
            value={profile.name}
            onChange={(value) => update({ name: value || null })}
          />
          <Field
            label='Target degrees, separated by commas'
            value={targetDegreesText}
            placeholder='MS, PhD'
            onChange={setTargetDegreesText}
          />
        </div>
      </Section>

      <Section title='Academic record'>
        <div className='grid gap-4 sm:grid-cols-2'>
          <div className='sm:col-span-2'>
            <Field
              label='Undergraduate school or ranking'
              value={profile.gpa_ranking}
              onChange={(value) => update({ gpa_ranking: value || null })}
            />
          </div>
          {numberField('gpa', 'GPA')}
          {numberField('gpa_base', 'GPA scale, such as 4')}
        </div>
      </Section>

      <Section title='Language tests' hint='Leave blank any you have not taken.'>
        <div className='grid gap-4 sm:grid-cols-3'>
          {numberField('toefl_scale_120', 'TOEFL (0–120)')}
          {numberField('toefl_scale_6', 'TOEFL (0–6)')}
          {numberField('ielts', 'IELTS (0–9)')}
        </div>
      </Section>

      <Section title='Work experience'>
        <EntryList
          items={profile.work_experiences}
          onChange={(work_experiences) => update({ work_experiences })}
          noun='work experience'
          summary={['title', 'company']}
          fields={[
            { key: 'company', label: 'Company' },
            { key: 'title', label: 'Title' },
            ...DATES,
            { key: 'description', label: 'Description', multiline: true },
          ]}
          blank={{ company: '', title: '', start_date: '', end_date: '', description: '' }}
        />
      </Section>

      <Section title='Research experience'>
        <EntryList
          items={profile.research_experiences}
          onChange={(research_experiences) => update({ research_experiences })}
          noun='research experience'
          summary={['title', 'institution']}
          fields={[
            { key: 'institution', label: 'Institution' },
            { key: 'title', label: 'Title' },
            ...DATES,
            { key: 'description', label: 'Description', multiline: true },
          ]}
          blank={{ institution: '', title: '', start_date: '', end_date: '', description: '' }}
        />
      </Section>

      <Section title='Publications'>
        <EntryList
          items={profile.publications}
          onChange={(publications) => update({ publications })}
          noun='publication'
          summary={['title', 'venue']}
          fields={[
            { key: 'title', label: 'Title' },
            { key: 'venue', label: 'Venue' },
            { key: 'year', label: 'Year' },
            { key: 'authors', label: 'Authors' },
          ]}
          blank={{ title: '', venue: '', year: '', authors: '' }}
        />
      </Section>

      <Section title='Preferences' hint='These affect ranking. They never remove a program.'>
        <div className='flex flex-col gap-8'>
          {STEPS.map((step) => (
            <PreferenceQuestion
              key={step.id}
              step={step}
              preferences={preferences}
              onChange={setPreferences}
            />
          ))}
        </div>
      </Section>

      <div className='border-t border-rule pt-8'>
        {submitError && (
          <p role='alert' className='mb-4 text-sm text-gap'>
            {submitError}
          </p>
        )}
        <button type='button' onClick={handleSubmit} disabled={submitting} className='btn'>
          {submitting ? 'Saving…' : 'Find matching programs'}
        </button>
      </div>
    </div>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className='grid gap-5 border-t border-rule py-8 md:grid-cols-[12rem_minmax(0,1fr)]'>
      <div>
        <h2 className='text-xl'>{title}</h2>
        {hint && <p className='mt-1 text-sm leading-relaxed text-muted'>{hint}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  multiline,
}: {
  label: string;
  value: string | number | null;
  onChange: (value: string) => void;
  type?: 'text' | 'number';
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <label className='block text-sm text-muted'>
      {label}
      {multiline ? (
        <textarea
          className='field field-sizing-content'
          rows={3}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className='field'
          type={type}
          step={type === 'number' ? 'any' : undefined}
          placeholder={placeholder}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

type TextKey<T> = Extract<keyof T, string>;

/** Collapsible rows for the three résumé lists. Newly added rows start open. */
function EntryList<T extends object>({
  items,
  onChange,
  noun,
  summary,
  fields,
  blank,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  noun: string;
  summary: TextKey<T>[];
  fields: readonly { key: TextKey<T>; label: string; multiline?: boolean }[];
  blank: T;
}) {
  const [initialCount] = useState(items.length);

  return (
    <div className='flex flex-col gap-3'>
      {items.map((item, i) => (
        <details
          key={i}
          open={i >= initialCount}
          className='rounded-sm border border-rule open:bg-surface'
        >
          <summary className='px-4 py-3 text-sm'>
            {summary.map((key) => item[key]).filter(Boolean).join(', ') || `New ${noun}`}
          </summary>
          <div className='grid gap-4 border-t border-rule p-4 sm:grid-cols-2'>
            {fields.map(({ key, label, multiline }) => (
              <div key={key} className={multiline ? 'sm:col-span-2' : undefined}>
                <Field
                  label={label}
                  multiline={multiline}
                  value={item[key] as string | number | null}
                  onChange={(value) =>
                    onChange(
                      items.map((other, idx) => (idx === i ? { ...other, [key]: value } : other)),
                    )
                  }
                />
              </div>
            ))}
            <button
              type='button'
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              className='link justify-self-start'
            >
              Remove this {noun}
            </button>
          </div>
        </details>
      ))}
      <button
        type='button'
        onClick={() => onChange([...items, { ...blank }])}
        className='link self-start'
      >
        Add {noun}
      </button>
    </div>
  );
}
