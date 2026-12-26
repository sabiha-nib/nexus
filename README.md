# NEXUS

**Turn Education into Economic Opportunity.**

NEXUS compares what employers require, what programs teach and what graduates can demonstrate, then shows which gap to close first and the evidence behind it.

> All organizations, people and figures in this repository are synthetic. There are no real customers, partnerships or employment outcomes.

Live demo: https://nexus-workforce-intelligence.vercel.app

## Run it

Needs Node.js 22.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. No account or environment variable is needed. To use Supabase or a model, copy `.env.example` to `.env.local` and fill in what you need.

## Where to look

| Page | What it shows |
| --- | --- |
| `/features` | The ten features, each with a link to its working screen |
| `/demo-user` | The student journey |
| `/demo-admin` | A simulated administrator, with changes kept in the browser |
| `/audit` | Every agent run, and the latest test results |
| `/app/skills-genome` | The Skills Gap Genome |

## How it works

- A deterministic engine (`src/lib/engine`) calculates every figure.
- Five bounded agents (`src/lib/agents`) explain those figures. Each answer is checked for schema, evidence, numbers and promises. A failed check discards the answer.
- Without a model key, agents use rules and say so on screen.
- Supabase stores the dataset and audit records, with row level security on every table. If it is unavailable, the app reads its bundled copy and says so.

## Documentation

- [Architecture](docs/architecture.md)
- [Testing](docs/testing.md)
- [Deployment](docs/deployment.md)
