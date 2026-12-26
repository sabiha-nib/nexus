# Testing

```bash
npm run build
```

```bash
npm start
```

In a second terminal:

```bash
npm test
```

This runs four suites in parallel and writes what happened to `src/generated/test-results.json`, which `/audit` displays after the next build.

| Suite | Covers |
| --- | --- |
| `tests/calculations.test.ts` | Formulas, thresholds, missing evidence, revenue arithmetic, dataset integrity |
| `tests/agents.test.ts` | Schemas, evidence, rejected output, fallback, injected instructions, tenant isolation |
| `tests/rls.sh` | The real migrations and policies on a temporary PostgreSQL server |
| `scripts/e2e.mjs` | Every route, the ten features, mobile widths, security headers |

The database suite needs PostgreSQL 16 installed. The browser suite needs Playwright with Chromium. Set `BASE_URL` to test another server, or `LIVE_URL` to check a deployed site as well. Live checks run one browser at a time, because Vercel's automatic protection refuses bursts from a single address.

## Not covered

- The quality of live model output, because no model key is configured.
- Sign-in with a real account, because the product has no sign-in screen yet.
- Penetration testing, load testing and review with a screen reader.
