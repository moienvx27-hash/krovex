# KROVEX AI — Text-First MVP Architecture Draft

## Status and decision boundary

Draft for technical review only. This document does not implement the assistant, select a model vendor, authorize paid services, change Supabase, or approve production release.

Recommended sequence: build and evaluate a text-only conversational MVP first, while keeping interfaces modular enough to add speech input/output later. This is a technical recommendation, not an owner-approved product decision.

## Why text-first

- It avoids introducing speech recognition, speech synthesis, audio storage, microphone permissions, and extra privacy questions into the first milestone.
- It allows Persian language quality, factuality, conversation context, safety behavior, and account isolation to be evaluated independently.
- It is more compatible with the current constrained budget and phone-only development workflow.
- It does not prevent a later voice experience; audio should be a separate capability behind explicit interfaces.

## Proposed logical components

1. **Messenger UI** — a dedicated AI conversation with text input, response rendering, loading state, retry, and clear unavailable/error states.
2. **Authenticated request boundary** — the client sends the user's authenticated request to a server-side endpoint. The server verifies the user identity; client-supplied user IDs are never trusted.
3. **Conversation access layer** — reads and writes only the requesting user's AI conversation records. Every query must enforce account ownership at the database boundary.
4. **Inference adapter** — a narrow server-side interface for a model runtime. The UI and conversation storage must not depend on a particular model provider's API shape.
5. **Response policy layer** — applies input/output limits, safe refusal behavior, timeout handling, and clear uncertainty handling.
6. **Evaluation harness** — runs a versioned Persian test set against candidate engines and records quality, latency, resource use, and reproducibility.

## Data minimization

- Store only the conversation content and metadata required for the feature.
- Define retention duration and user deletion behavior before storing real conversations.
- Do not use private human-to-human messages as training data.
- Do not place prompts, conversation text, credentials, or tokens in routine application logs.
- Do not expose service-role keys, model secrets, or privileged inference credentials to the browser.
- Use synthetic sample conversations during development and tests.

## Model independence

The long-term target remains a KROVEX-owned core engine. A temporary experimental adapter may be used to compare local/open-weight candidates, but it must not become an unreviewed production dependency. No model or hosting option is selected in this draft.

Before any candidate is accepted, document:
- license and permitted use,
- Persian evaluation results,
- hardware and memory requirements,
- inference speed on available hardware,
- training/fine-tuning data provenance and consent,
- operational cost at expected usage,
- security and update process,
- a credible path toward KROVEX-owned model weights and infrastructure.

## Audio extension boundary

If voice is approved later, add separate speech-input and speech-output adapters. Do not request microphone permission or collect audio in the text MVP. Audio retention, transcription retention, consent, deletion, and on-device versus server-side processing require a separate review.

## Threats to test before release

- Cross-account conversation access.
- Prompt injection in user content and retrieved context.
- Secret or private-data leakage in responses and logs.
- Oversized requests, abuse, and resource exhaustion.
- Model timeout, malformed output, and unavailable inference.
- Incorrect claims that the assistant completed an external action.
- Unsafe or overconfident answers, especially in Persian.

## Implementation gates

1. Owner approves text-first interaction and the exact v1 scope.
2. Retention and deletion rules are specified.
3. A Persian evaluation set and pass criteria are agreed.
4. Candidate engine feasibility is tested without paid commitments.
5. A threat model and account-isolation test plan are reviewed.
6. Only then may a non-production feature-flagged implementation be proposed.
7. Deployment, database/RLS changes, paid services, and production release require separate explicit approval.
