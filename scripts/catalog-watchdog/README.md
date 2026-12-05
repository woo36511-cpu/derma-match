# External scheduler preflight (not activated)

Existing GitHub schedules, host limits, checkpoint ref and six-hour production publication remain unchanged.
Only the existing main brand-discovery and qualification dry-run workflows are allowlisted. Photo remains excluded pending action approval. Never dispatch production publication.

Supabase project dearsince-seoul has pg_cron and Vault; pg_net is not installed. The dedicated GitHub credential is not configured. Never copy credentials into the repository or chat. Before activating:
1. Create a GitHub fine-grained token restricted to woo36511-cpu/derma-match, Actions read/write, with an expiry. Store it directly in an approved server-side secret store, not the public client. Supabase Vault name: dearsince_catalog_github_token (or choose Edge Function secrets and document that configuration).
2. Review a real dispatcher implementation, with authenticated scheduler calls, a private durable atomic per-workflow lease, bounded API timeout, workflow history validation, cooldown, and fail-closed response handling. No public dispatch endpoint. The preflight decision is not a real dispatch and cannot create a run.
3. Run unit tests, a real read-only observation phase and compare GitHub run IDs before/after. Test concurrency, 403/429, ambiguous HTTP response and queued runs. Do not enable pg_net or schedule writes until credential and runtime wiring are verified.
4. Only then activate the missed-run fallback. Keep the original cron, don't repeatedly trigger failed jobs, and check GitHub concurrency groups. To disable, pause only the watchdog; never change the experience aggregation job.

Official documentation:
- https://supabase.com/docs/guides/cron/quickstart
- https://supabase.com/docs/guides/functions/schedule-functions
- https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event
