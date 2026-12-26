# Deployment

## Supabase

1. Create a project.
2. Run the files in `supabase/migrations` in order, then `supabase/seed.sql`.
3. Create a random audit token and store only its hash:

   ```sql
   insert into private.server_tokens (name, token_sha256) values ('audit', encode(sha256('YOUR_TOKEN'::bytea), 'hex'));
   ```

## Vercel

1. Import the repository as a Next.js project.
2. Add the variables from `.env.example`. Mark `NEXUS_AUDIT_TOKEN` and `ANTHROPIC_API_KEY` as sensitive.
3. For a public demo, turn off Vercel Authentication under Deployment Protection.
4. Deploy, then open `/api/health`. It should report `"data": "supabase"`.

`vercel.json` runs functions in Mumbai, near the database. Change the region if yours is elsewhere.

## Before real use

Add a sign-in screen, replace the synthetic data, move rate limiting to shared storage, and commission a security review.
