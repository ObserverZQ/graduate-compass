import type { ProgramMatchResult } from '@/lib/types';

/** One ranked program, laid out like an entry in a report. */
export default function MatchEntry({ result }: { result: ProgramMatchResult }) {
  return (
    <article className='grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-b border-rule py-7 sm:grid-cols-[3.5rem_minmax(0,1fr)_7rem] sm:gap-x-5'>
      <p className='font-serif text-3xl leading-none text-accent'>
        <span className='sr-only'>Rank </span>
        {String(result.rank).padStart(2, '0')}
      </p>

      <div>
        <h3 className='text-xl leading-snug sm:text-2xl'>{result.name}</h3>
        <p className='eyebrow mt-1'>
          {result.university} · {result.country}
        </p>
      </div>

      <div className='col-start-2 mt-4 sm:col-start-3 sm:mt-0 sm:text-right'>
        <p className='font-serif text-3xl leading-none'>
          {result.fit_score}
          <span className='text-base text-muted'> / 100</span>
        </p>
        <div className='mt-2 h-1 bg-rule' aria-hidden='true'>
          <div className='h-1 bg-accent' style={{ width: `${result.fit_score}%` }} />
        </div>
        <p className='mt-1.5 text-xs text-muted'>Fit score</p>
      </div>

      <div className='col-start-2 mt-5 flex flex-col gap-4 text-sm leading-relaxed'>
        {result.strengths.length === 0 && <p>{result.why_match}</p>}
        <Evidence label='Meets' color='text-met' items={result.strengths} />
        <Evidence label='Gap' color='text-gap' items={result.gaps} />
        <Evidence label='Unknown' color='text-unknown' items={result.uncertainties} />
        <p className='text-muted'>
          <span className='font-medium text-ink'>Next step.</span> {result.next_action}
        </p>
        {result.official_website && (
          <a
            href={result.official_website}
            target='_blank'
            rel='noopener noreferrer'
            className='link self-start'
          >
            Official program page
            <span className='sr-only'> for {result.name} (opens in a new tab)</span>
          </a>
        )}
      </div>
    </article>
  );
}

function Evidence({ label, color, items }: { label: string; color: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className='grid gap-x-4 gap-y-1 sm:grid-cols-[5rem_minmax(0,1fr)]'>
      <h4 className={`font-mono text-xs uppercase leading-6 tracking-wider ${color}`}>{label}</h4>
      <ul className='flex flex-col gap-1'>
        {items.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
