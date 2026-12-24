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

## Additional candidate source artifacts discovered in other branches

A read-only scan of all visible repository branches found eight additional SQL files in older feature/integration branches. These files are **candidate source material**, not verified originals for the applied ledger. Their timestamps do not exactly match the live migration versions, and at least one explicitly labels itself source-only.

| Candidate branch | Candidate file | Candidate topic | Verification status |
|---|---|---|---|
| `core/v1-foundation` (`42108cfb424efea13e206550ead9586d8c150c01`) | `20261218123000_krovex_messaging_core_v1.sql` | Messaging foundation | Candidate; applied version not matched |
| `core-v1-foundation` (`1fc69df7acc57f90dfb2cc0d224084a88d44d3ce`) | `20261218130000_krovex_core_v1_expansion.sql` | Core schema/policy expansion | Candidate; applied version not matched |
| `core-v1-foundation` | `20261218131500_krovex_idempotency_poll_results_and_gifts.sql` | Message idempotency, poll results, entitlements/gifts | Strong topic overlap with applied `20261218093206`; exact SQL/version unverified |
| `core-v1-foundation` | `20261218133000_tighten_poll_and_bot_secrets.sql` | Poll mutation restrictions and private bot tokens | Strong topic overlap with applied `20261218093341`; exact SQL/version unverified |
| `core-v1-foundation` | `20261218140000_private_conversation_realtime_broadcast.sql` | Conversation-scoped Realtime | Strong topic overlap with applied `20261218093447`; exact SQL/version unverified |
| `core-v1-foundation` | `20261218142000_secure_direct_conversation_creation.sql` | Direct-chat membership and RPC | Strong topic overlap with applied `20261218093515`; exact SQL/version unverified |
| `core-v1-foundation` | `20261218150000_krovex_social_posts_statuses_live.sql` | Posts, statuses, live metadata | Strong topic overlap with applied `20261218094341`; exact SQL/version unverified |
| `feature/krovex-storage-memory-foundation` (`866421a0aef7a47af7f0074048d93b4b63b157a6`) | `20261218170000_harden_social_status_and_live_controls.sql` | Social visibility and server-managed live fields | Explicitly marked source-only; do not apply |

### Interpretation

- These discoveries improve provenance and may recover much of the intended SQL history.
- They do not recover the five early auth/profile migrations or all later corrective conversation migrations by exact applied version.
- The current branch's three migration files remain separate artifacts. Similar topic/name is not sufficient to choose one version over another.
- The source-only `20261218170000` file is especially important: its own header says not to apply it to the live database before reconciliation.
- Before any recovery commit, obtain complete candidate files, compare each against the deployed definitions and later corrective migrations, preserve SHA-256 hashes, and document the chosen canonical source and reason.

### Updated safe next step

Build a provenance matrix across every branch and every applied ledger version. Keep candidate SQL in an isolated review document or recovery branch only after exact file hashes and branch commits are captured. Do not copy candidate files into the active experimental branch as executable migrations yet.

## Historical reconciliation note and corrected static finding

An older repository document dated 2026-12-18 recorded a 15-entry live migration ledger and six candidate migration files in the `core-v1-foundation` branch. The current live ledger has 21 entries: those original 15 plus six later migrations:

- `20261218111406 secure_private_posts_and_complete_fk_indexes`
- `20261218135908 fix_conversation_creator_membership`
- `20261218135939 correct_conversation_rpc_builtin_resolution`
- `20261218135955 move_conversation_definer_into_private_schema`
- `20261218140057 respect_creator_membership_trigger_in_conversation_rpc`
- `20261218140132 upsert_conversation_creator_membership`

The six later corrective entries are not represented by exact-version SQL files in the current branch or the candidate migration lists found so far. The conversation-related corrections are particularly important: do not reconstruct the earlier conversation RPC and assume it represents the final deployed behavior.

An older note described the legacy `20261218123000_krovex_messaging_core_v1.sql` as having malformed dollar quoting. A fresh static scan of that exact candidate found seven balanced `$$ ... $$` function blocks plus one balanced `DO $$ ... END $$` block. That scan does **not** prove the whole SQL parses or is safe to execute; it means the earlier dollar-quote warning was not reproduced by this simple delimiter check. Treat the old warning as unverified, and keep the file non-executable until a proper PostgreSQL parser/isolated replay validates it.

The older document's 15-entry count is historical, not the current ledger count. The current 21-entry read-only Supabase ledger remains the authoritative applied-version inventory.

## Candidate Git blob provenance

Git object IDs below identify the exact candidate file contents recovered from the listed branch trees. They are Git blob IDs (not SHA-256 hashes and not proof that the content was applied to production).

| Candidate file | Git blob object ID |
|---|---|
| `20261218123000_krovex_messaging_core_v1.sql` | `2824586f7f5559b16e74dc318d936007cf673443` |
| `20261218130000_krovex_core_v1_expansion.sql` | `06192f859475525dbc702525d9297eb1ced75435` |
| `20261218131500_krovex_idempotency_poll_results_and_gifts.sql` | `79d32cc6b58a1fb53a2601e7e64ef3cc77763118` |
| `20261218133000_tighten_poll_and_bot_secrets.sql` | `226fbefa36525fae386d1a3f30b6b220720c38c0` |
| `20261218140000_private_conversation_realtime_broadcast.sql` | `99a30b78ce64ab706cfb8a8fa6b36a92c62ff883` |
| `20261218142000_secure_direct_conversation_creation.sql` | `037fd502f492e4559eaf3bc10c69b5058d3d07bf` |
| `20261218150000_krovex_social_posts_statuses_live.sql` | `11807a05a001276b9d67fa097007d61e2628b2d2` |
| `20261218170000_harden_social_status_and_live_controls.sql` | `4d5a40002b5a2f8aa640329c51787469cb73c0b2` |

The six-file set from `core-v1-foundation` is byte-identical by Git blob identity to the same six files found in `feature/krovex-storage-memory-foundation`. This improves provenance confidence but does not establish a match to the live migration versions.
