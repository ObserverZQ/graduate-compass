/** Show the third API call's progress and explained program results. */
'use client';

import { useEffect, useState } from 'react';
import MatchEntry from '@/components/match-entry';
import { streamMatches } from '@/lib/api';
import type { ProgramMatchResult } from '@/lib/types';

interface MatchResultsProps {
  sessionId: string;
  onEditProfile: () => void;
}

interface StageLine {
  stage: string;
  message: string;
  done: boolean;
}

export default function MatchResults({ sessionId, onEditProfile }: MatchResultsProps) {
  const [attempt, setAttempt] = useState(0);

  // A new keyed run gets fresh state; the prior stream is aborted on unmount.
  return (
    <MatchResultsRun
      key={`${sessionId}:${attempt}`}
      sessionId={sessionId}
      onEditProfile={onEditProfile}
      onRetry={() => setAttempt((current) => current + 1)}
    />
  );
}

function MatchResultsRun({
  sessionId,
  onEditProfile,
  onRetry,
}: MatchResultsProps & { onRetry: () => void }) {
  const [message, setMessage] = useState('Starting your program review…');
  const [stages, setStages] = useState<StageLine[]>([]);
  // The planner's own sentence about what it searched for.
  const [method, setMethod] = useState<string>();
  const [compared, setCompared] = useState<number>();
  const [progress, setProgress] = useState<string>();
  const [warning, setWarning] = useState<string>();
  const [results, setResults] = useState<ProgramMatchResult[]>([]);
  const [disclaimer, setDisclaimer] = useState<string>();
  const [status, setStatus] = useState<'running' | 'complete' | 'error'>('running');
  const [canRetry, setCanRetry] = useState(false);
  useEffect(() => {
    const controller = new AbortController();

    async function run() {
      try {
        for await (const event of streamMatches(sessionId, controller.signal)) {
          if (event.message) setMessage(event.message);
          if (event.type === 'stage_started' && event.stage) {
            const line = { stage: event.stage, message: event.message ?? '', done: false };
            setProgress(undefined);
            setStages((current) => [...current, line]);
          }
          if (event.type === 'stage_completed') {
            const { stage, message: finished, count } = event;
            setStages((current) =>
              current.map((line) =>
                line.stage === stage
                  ? { ...line, message: finished ?? line.message, done: true }
                  : line,
              ),
            );
            if (stage === 'planning') setMethod(finished);
            if (stage === 'discovery') setCompared(count);
          }
          if (event.type === 'stage_progress' && event.total !== undefined) {
            setProgress(`${event.processed} of ${event.total} programs reviewed`);
          }
          if (event.type === 'warning' && event.message) {
            setWarning(event.message);
          }
          if (event.type === 'complete') {
            setResults(event.results ?? []);
            setDisclaimer(event.disclaimer);
            setProgress(undefined);
            setStatus('complete');
          }
          if (event.type === 'error') {
            setProgress(undefined);
            setCanRetry(event.retryable ?? false);
            setStatus('error');
          }
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setMessage(error instanceof Error ? error.message : 'Matching failed. Please try again.');
        setCanRetry(true);
        setStatus('error');
      }
    }
    void run();
    return () => controller.abort();
  }, [sessionId]);

  return (
    <div>
      {status === 'running' && (
        <div className='border-t-2 border-ink'>
          <p className='sr-only' role='status'>
            {message}
          </p>
          <ol>
            {stages.map((line) => (
              <li
                key={line.stage}
                className='grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 border-b border-rule py-3 text-sm'
              >
                <span className={line.done ? 'text-met' : 'text-muted'}>
                  {line.done ? 'Done' : 'Working'}
                </span>
                <span className={line.done ? 'text-muted' : undefined}>
                  {line.message}
                  {!line.done && progress && (
                    <span className='mt-1 block text-muted'>{progress}</span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {status === 'error' && (
        <div className='border-l-2 border-gap pl-5'>
          <p role='alert' className='font-serif text-xl leading-relaxed'>
            {message}
          </p>
          <div className='mt-5 flex flex-wrap items-center gap-x-6 gap-y-3'>
            {canRetry && (
              <button type='button' onClick={onRetry} className='btn'>
                Try again
              </button>
            )}
            <button type='button' onClick={onEditProfile} className={canRetry ? 'link' : 'btn'}>
              Edit your profile
            </button>
          </div>
        </div>
      )}

      {status === 'complete' && method && (
        <section aria-labelledby='method' className='mb-10 max-w-2xl'>
          <h2 id='method' className='text-xl'>
            Method
          </h2>
          <p className='mt-2 font-serif text-lg italic leading-relaxed'>{method}</p>
          <p className='mt-2 text-sm text-muted'>
            {compared !== undefined && `${compared} programs considered. `}
            <button type='button' onClick={onEditProfile} className='link'>
              Edit your profile and rerun
            </button>
          </p>
        </section>
      )}

      {warning && <p className='mb-6 text-sm text-unknown'>{warning}</p>}

      {status === 'complete' && (
        <>
          <p className='sr-only' role='status'>
            {message}
          </p>
          <div className='border-t-2 border-ink'>
            {results.map((result) => (
              <MatchEntry key={result.program_id} result={result} />
            ))}
          </div>
          {disclaimer && (
            <p className='mt-4 max-w-2xl text-sm leading-relaxed text-muted'>{disclaimer}</p>
          )}
        </>
      )}
    </div>
  );
}
