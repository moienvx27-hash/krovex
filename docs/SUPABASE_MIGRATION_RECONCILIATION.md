# Supabase migration reconciliation

Checked: 2026-12-18
Project: `idptmiyntxcleikqtswp`

## Applied migration history
The live Supabase migration history contains 15 versions:
- 20261218085151 harden_profiles_and_trigger_function_grants
- 20261218085311 optimize_profiles_rls_auth_uid
- 20261218085643 krovex_username_auth_foundation
- 20261218085714 harden_krovex_auth_rate_limits
- 20261218085754 krovex_username_constraints_and_recovery_codes
- 20261218093113 krovex_core_v1_polls_bots_settings_premium
- 20261218093119 lock_server_managed_profile_fields
- 20261218093206 krovex_idempotency_poll_results_and_gifts
- 20261218093321 remove_exposed_definer_rpcs_and_secure_poll_aggregates
- 20261218093332 make_poll_aggregates_atomic
- 20261218093341 tighten_poll_mutation_and_isolate_bot_tokens
- 20261218093447 private_conversation_realtime_broadcast
- 20261218093515 secure_direct_conversation_creation
- 20261218093538 add_atomic_poll_creation_rpc
- 20261218094341 krovex_social_posts_statuses_live

## Source-control mismatch
The active code branch currently tracks only these migration files:
- 20261218130000_krovex_core_v1_expansion.sql
- 20261218131500_krovex_idempotency_poll_results_and_gifts.sql
- 20261218133000_tighten_poll_and_bot_secrets.sql
- 20261218140000_private_conversation_realtime_broadcast.sql
- 20261218142000_secure_direct_conversation_creation.sql
- 20261218150000_krovex_social_posts_statuses_live.sql

Their timestamps do not match the applied versions, and several applied versions have no clearly corresponding tracked source file. The legacy branch additionally contains a messaging-core SQL file with malformed dollar quoting and it is not safe to execute as-is.

## Safety decision
- The live schema is currently the source of truth.
- Do not replay any of these SQL files against the already-migrated project.
- Do not rename migration files to guessed timestamps: that could create a false migration history or make CLI deploy attempt duplicate schema changes.
- Before enabling Supabase CLI migrations for production, reconstruct and review a complete canonical migration set from the actual schema, then verify it in a separate clean database/project. No paid project or plan is required for this documentation step.
