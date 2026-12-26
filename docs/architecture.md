# Architecture

```
Browser (React, Recharts; demo edits kept in localStorage)
   │
Next.js pages and route handlers (Zod validation, rate limit)
   │
Agent orchestrator ── provider: model (optional) or rules
   │
Deterministic engine (pure functions, no I/O)
   │
Repository ── Supabase (row level security) or bundled dataset
```

## Main decisions

**The engine owns the numbers.** Alignment, gaps, demand and confidence are pure functions. A model can only reword them. Any number in a model answer that the engine did not produce causes the answer to be rejected.

**Missing evidence stays missing.** A program with no assessed graduates has no gap score. Curriculum coverage is reported separately and is never used as a stand-in for ability.

**Demo changes never reach the database.** Administrator edits in `/demo-admin` and `/admin` are an overlay in the visitor's browser. The production write route requires a valid sign-in, and the database checks the person's role again.

## Formulas

| Measure | Formula |
| --- | --- |
| Proficiency | Level × 20, capped at 100 |
| Gap | max(0, required − demonstrated) |
| Severity | Low under 25, moderate under 50, high under 75, critical from 75 |
| Alignment Index | Σ(weight × coverage) ÷ Σ weight, with partial credit for depth |
| Curriculum coverage | Weight with supported evidence ÷ total weight |

Demand counts each employer once per occupation and competency. The weights are in `src/lib/engine/index.ts`.

## An agent run

1. Validate the request against a strict schema. Unknown fields, including protected characteristics, are refused.
2. Limit the context to the tenants the task needs.
3. Remove learner text that looks like an instruction.
4. Calculate the figures.
5. Stop if there is too little evidence.
6. Ask the provider for an explanation.
7. Check schema, references, numbers and promises.
8. Fall back to rules if anything fails.
9. Record the run without learner free text.

## Data

`supabase/migrations` defines the schema and policies. `src/data/seed.ts` is the only source of the dataset, and `npm run seed:sql` generates `supabase/seed.sql` from it.

`record_demo_run` is the one function anonymous callers may use to write. It requires a server-held token, validates its input and can only add audit records. Supabase's security advisor flags it as a public `SECURITY DEFINER` function; this is deliberate.
