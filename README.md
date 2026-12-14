# Graduate Compass

An AI agent that reads your résumé and recommends graduate programs that fit
your background and preferences, with the evidence behind each match.

**Try it:** https://graduate-compass.vercel.app. Upload a PDF résumé, answer a
few optional preference questions, review what was extracted, and get up to
eight ranked programs.

## How it works

1. **Résumé reading.** DeepSeek extracts GPA, test scores, experience, and
   research into a structured profile. You review and correct it before
   anything is matched.
2. **Planning (the agent's decision).** A planner reads the direction-bearing
   parts of your profile (target degree, interests, experience, preferences;
   never your name, GPA, or test scores) and either writes a focused search
   query or stops and asks you which field you want to study.
3. **Hybrid retrieval.** Programs are ranked by meaning (pgvector cosine
   similarity on DashScope `text-embedding-v4` embeddings, weight 0.7) plus
   exact word overlap (weight 0.3). Degree is a hard filter; preferences such
   as location never remove a program.
4. **Deterministic scoring.** Typed tools compare your profile with published
   requirements and your preferences, then rank. The model never scores or
   ranks, so the same profile gives the same result.
5. **Live progress.** Each stage streams to the browser over Server-Sent
   Events (`POST /match/stream`).

If the planner or embedding service is unavailable, matching still finishes
using your profile text and keyword overlap, and the page shows a warning.
Fit scores are not admission probabilities; check each program's official
page. Design notes are in [ARCHITECTURE.md](ARCHITECTURE.md).

**Privacy:** your résumé text and reviewed profile are sent to DeepSeek and
stored in the project's Supabase database.

## Stack

Next.js and TypeScript (frontend, on Vercel), FastAPI (backend, on FastAPI
Cloud), PostgreSQL with pgvector on Supabase, DeepSeek for extraction and
planning, DashScope for embeddings.

## Run it locally

You need Python 3.12, [Bun](https://bun.sh/), and your own keys and database:

- a Supabase project with the `pgvector` extension and the tables described in
  [apps/SCHEMA.md](apps/SCHEMA.md) (the program catalogue is not included in
  this repository);
- a DeepSeek API key and an Alibaba Cloud DashScope API key.

1. Create a `.env` file in the repository root (never commit it):

   ```bash
   DATABASE_URL=postgresql+asyncpg://...   # Supabase async connection URL
   SUPABASE_URL=https://<project>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=...
   DEEPSEEK_API_KEY=...
   DASHSCOPE_API_KEY=...
   ```

2. Embed your programs once (fills `programs.embedding`):

   ```bash
   python3.12 -m venv .venv
   .venv/bin/python -m pip install -r requirements.txt
   .venv/bin/python -m apps.scripts.embed_programs
   ```

3. Start the backend:

   ```bash
   .venv/bin/uvicorn apps.api.main:app --reload --env-file .env
   ```

4. In a second terminal, start the frontend:

   ```bash
   cd web && bun install --frozen-lockfile && bun dev
   ```

Open http://localhost:3000. API docs are at http://localhost:8000/docs, and
http://localhost:8000/health checks the database connection. The frontend
calls `http://localhost:8000` unless `NEXT_PUBLIC_API_URL` is set in
`web/.env.local`.

## Tests

```bash
.venv/bin/python -m pytest tests
```

The tests mock the database and model calls, so they make no network
requests. The five variables above must still exist because the API clients
are created at import time; with no `.env`, placeholder values work:

```bash
DATABASE_URL=postgresql+asyncpg://x:x@localhost/x SUPABASE_URL=http://localhost \
SUPABASE_SERVICE_ROLE_KEY=x DEEPSEEK_API_KEY=x DASHSCOPE_API_KEY=x \
.venv/bin/python -m pytest tests
```

## COMS W4995 individual open-source project

Evidence for each phase of the optional individual project in the
[Agentic Engineering syllabus](https://course.nickgu.me/syllabus-revised.pdf):

| Phase | Criterion | Evidence |
| --- | --- | --- |
| Built (1 pt) | Working agent, public repository, README a stranger can follow, a license | This repository; [How it works](#how-it-works) and [Run it locally](#run-it-locally); [MIT license](LICENSE) |
| Shipped (2 pts) | Runs for someone who is not me | Public deployment at https://graduate-compass.vercel.app (frontend on Vercel, API on FastAPI Cloud) |
| Launch (1 pt) | Posted where the relevant people are | [Launch post on X](https://x.com/gaoziqingno1/status/2132317160185729027) |
| Listen (1 pt) | Collect feedback and record what it changed | Not completed |

AI use: commits written with Claude Code carry a `Co-Authored-By:` trailer
naming the model.

## License

[MIT](LICENSE)
