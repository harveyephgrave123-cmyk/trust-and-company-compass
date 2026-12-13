# Production deployment notes

## Current state
- Frontend: TanStack Start, synced from GitHub to Lovable.
- Backend: Supabase (Lovable Cloud).
- Migrations live in `drizzle/migrations/`. Apply them manually in the Lovable SQL editor.

## Before go-live
1. Apply all pending migrations (especially 0008 and 0009).
2. Replace seed data with real client records (export from current system, map to records + relationships tables).
3. Configure email provider (Resend / Postmark / Supabase Edge Function) and wire the Reminders page to send overnight.
4. Set up overnight screening job (cron) that updates `lastScreened` / `nextScreening` on Individuals and Connected parties.
5. Restrict God role to a single break-glass account and remove the forced-God override in `workspace.functions.ts`.

## Data migration outline
- Trusts / Companies / Foundations → `records` (kind, name, ref, data jsonb).
- Individuals → `records` (kind = Individual).
- Connected third parties → `records` (kind = ConnectedParty) + `relationships` rows.
- CDD documents → existing CDD tables or `records.data.documents`.
