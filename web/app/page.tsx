import Link from 'next/link';
import MatchEntry from '@/components/match-entry';
import type { ProgramMatchResult } from '@/lib/types';

const STAGES = [
  {
    name: 'Read',
    detail:
      'Your résumé becomes a structured profile: GPA, test scores, experience and research. You check and correct it before anything is matched.',
  },
  {
    name: 'Plan',
    detail:
      'An AI agent decides what to search for from your background and preferences. If your field of study is unclear, it stops and asks.',
  },
  {
    name: 'Rank',
    detail:
      'Fixed rules compare you with each program’s published requirements. The AI never sets a score, so every rank can be explained.',
  },
];

// Taken from a real run with a made-up applicant profile.
const EXAMPLE: ProgramMatchResult = {
  rank: 1,
  program_id: 'example',
  name: "Master's Program in Computer Science (MPCS)",
  university: 'University of Chicago',
  country: 'US',
  fit_score: 82,
  why_match: '',
  strengths: [
    'Normalized GPA 3.60 meets the published minimum 3.00.',
    'TOEFL 105 meets the published minimum 104.',
    'The program location US matches a stated preference.',
  ],
  gaps: [],
  uncertainties: [],
  next_action: 'Review the official curriculum and application requirements.',
  official_website: null,
};

export default function Home() {
  return (
    <main className='mx-auto w-full max-w-4xl px-6 pb-24'>
      <section className='max-w-2xl py-16 sm:py-24'>
        <h1 className='text-4xl leading-[1.1] tracking-tight sm:text-6xl'>
          Graduate programs that fit your record, with the evidence.
        </h1>
        <p className='mt-6 text-lg leading-relaxed text-muted'>
          Upload your résumé and receive up to eight ranked programs. Each one
          shows which published requirements you meet, where you fall short, and
          what is still unknown.
        </p>
        <Link href='/resume' className='btn mt-8'>
          Upload your résumé
        </Link>
      </section>

      <section aria-labelledby='how'>
        <h2 id='how' className='border-b-2 border-ink pb-3 text-2xl'>
          How it works
        </h2>
        <ol>
          {STAGES.map(({ name, detail }) => (
            <li
              key={name}
              className='grid gap-1 border-b border-rule py-5 sm:grid-cols-[10rem_minmax(0,1fr)]'
            >
              <h3 className='text-xl'>{name}</h3>
              <p className='leading-relaxed text-muted'>{detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby='example' className='mt-20'>
        <h2 id='example' className='border-b-2 border-ink pb-3 text-2xl'>
          An example entry
        </h2>
        <MatchEntry result={EXAMPLE} />
        <p className='mt-3 text-sm text-muted'>
          From a run with a fictional applicant. A fit score is not an
          admission probability.
        </p>
      </section>

      <section aria-labelledby='data' className='mt-20 max-w-2xl'>
        <h2 id='data' className='text-2xl'>
          Coverage and your data
        </h2>
        <p className='mt-3 leading-relaxed text-muted'>
          The catalogue is small for now: 24 programs. Your résumé and profile
          are stored in our database, and their text is processed by two outside
          AI services, DeepSeek and Alibaba Cloud. Remove anything you would
          rather not share before uploading.
        </p>
      </section>
    </main>
  );
}
