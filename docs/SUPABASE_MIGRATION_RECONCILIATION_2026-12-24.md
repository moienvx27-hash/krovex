# Supabase Migration Reconciliation — Read-only Inventory

Date: 2026-12-24
Status: BLOCKER — inventory only; no migration has been generated, applied, reordered, renamed, or marked as resolved.

## Executive finding

The live Supabase migration ledger contains 21 applied versions. The experimental Git branch contains three checked-in SQL migration files. None of the three checked-in filenames has an exact version match with the live ledger.

This is stronger and more precise than saying simply that 18 files are missing: **the checked-in branch does not contain the exact source artifact for any of the 21 applied migration versions.** Some files have similar names or topics, but similarity is not proof of equivalence.

## Live migration ledger (21)

| Applied version | Applied name | Exact version file in branch |
|---|---|---|
| 20261218085151 | harden_profiles_and_trigger_function_grants | No |
| 20261218085311 | optimize_profiles_rls_auth_uid | No |
| 20261218085643 | krovex_username_auth_foundation | No |
| 20261218085714 | harden_krovex_auth_rate_limits | No |
| 20261218085754 | krovex_username_constraints_and_recovery_codes | No |
| 20261218093113 | krovex_core_v1_polls_bots_settings_premium | No |
| 20261218093119 | lock_server_managed_profile_fields | No |
| 20261218093206 | krovex_idempotency_poll_results_and_gifts | No |
| 20261218093321 | remove_exposed_definer_rpcs_and_secure_poll_aggregates | No |
| 20261218093332 | make_poll_aggregates_atomic | No |
| 20261218093341 | tighten_poll_mutation_and_isolate_bot_tokens | No |
| 20261218093447 | private_conversation_realtime_broadcast | No |
| 20261218093515 | secure_direct_conversation_creation | No |
| 20261218093538 | add_atomic_poll_creation_rpc | No |
| 20261218094341 | krovex_social_posts_statuses_live | No |
| 20261218111406 | secure_private_posts_and_complete_fk_indexes | No |
| 20261218135908 | fix_conversation_creator_membership | No |
| 20261218135939 | correct_conversation_rpc_builtin_resolution | No |
| 20261218135955 | move_conversation_definer_into_private_schema | No |
| 20261218140057 | respect_creator_membership_trigger_in_conversation_rpc | No |
| 20261218140132 | upsert_conversation_creator_membership | No |

## Checked-in branch files (3)

| Branch file | SHA | Notes |
|---|---|---|
| `20261218134500_secure_poll_results_and_entitlements.sql` | `4675548031467646f9f7daa360992e13104e8fbf` | Topic overlaps poll aggregate / entitlement hardening, but no exact ledger version. |
| `20261218135000_isolate_bot_tokens_and_poll_permissions.sql` | `97d301508acebe817e73b6edd3c6b21df7ad3910` | Topic overlaps poll mutation / bot token isolation, but no exact ledger version. |
| `20261218143000_add_atomic_poll_creation_rpc.sql` | `0fd1d72c52353923caa9ac78be991d3272368670` | Name resembles applied version `20261218093538`, but version differs by hours; exact equivalence is unproven. |

## Why timestamps/names cannot be silently reconciled

- Migration ledgers identify applied migration versions, not just filenames or broad topics.
- A file with a similar name may contain different SQL, omit later corrections, or reintroduce a superseded function/policy.
- Reordering or renaming old migrations can cause a reset or another environment to execute a different sequence than production.
- The current branch's three files include statements that may overlap with applied migrations. Replaying them blindly risks duplicate objects, changed privileges, or trigger/function behavior drift.

## Safe recovery plan

1. Obtain the authoritative original SQL for all 21 applied versions from the source repository, release artifact, secure backup, or the person/system that applied them. Do not reconstruct from names.
2. Compare each original SQL file with the exact deployed schema and object definitions. Record SHA-256 for each recovered file.
3. Identify the three current branch files as either exact originals, superseded drafts, or unrelated experiments only after content-level diff against the recovered originals.
4. Rebuild the migration directory in a separate recovery branch and validate a clean disposable database from zero.
5. Compare the rebuilt schema, functions, grants, RLS policies, triggers, indexes, and storage policies against a read-only production inventory.
6. Only after parity and isolated tests pass, request owner review of a written rollout/rollback plan. No production migration is authorized by this document.

## Acceptance gate

- All 21 original migration SQL files recovered with provenance and hashes.
- A clean database can replay all migrations in order without manual intervention.
- Resulting schema/object inventory matches the reviewed production inventory.
- RLS, function grants, triggers, indexes, Storage policies and Auth integration are tested under non-service roles.
- No unresolved BLOCKER or ERROR remains in the migration-reconciliation scope.

## Explicit non-actions

- No Supabase development branch was created (to avoid unapproved cost).
- No migration was applied, repaired, marked as applied, renamed, deleted, or reordered.
- No production schema, data, RLS, grants, Auth, Storage, or Edge Function was changed.
