# KROVEX Messenger — AI Assistant v1 Scope

## Product definition

KROVEX AI in the initial KROVEX Messenger releases is a conversational assistant inside the messenger. A user opens a dedicated assistant conversation, asks a question, and receives an answer.

It is not a phone-control agent or an automation operator.

## Included in the initial scope

- A clearly identified, dedicated AI conversation in the conversation list.
- Text questions and text answers.
- Persian-first question understanding and response generation.
- Conversation context sufficient to answer follow-up questions, subject to explicit privacy and retention rules.
- A voice conversation path (speech input and spoken answer) as a planned capability, introduced only after speech recognition, speech synthesis, privacy, latency, and cost are separately verified.
- Clear indication when the assistant is unavailable or cannot confidently answer.

## Explicitly excluded from v1

- Android system permissions or device-control APIs.
- Making calls, taking photos, reading contacts, or controlling other apps.
- Sending messages on the user's behalf to other people or groups.
- Creating channels, websites, videos, or external accounts.
- Autonomous background actions, external operators, or purchases.
- Claiming that the assistant has performed an action outside the chat.

## Architecture and independence requirements

- Keep the assistant as a distinct application capability within KROVEX Messenger, not as a hidden phone-control feature.
- Keep model inference behind a server-side boundary; never ship privileged model or database secrets in the browser.
- The long-term target is a KROVEX-owned conversational engine. A third-party AI API must not become a required production dependency for the core assistant.
- Open-weight models may be studied or used for temporary experiments only; they do not satisfy the final independence requirement.
- Do not select paid inference, hosting, or speech services until the owner approves a costed plan. The current constrained budget means early work should prioritize requirements, evaluation datasets, architecture, and local/offline feasibility research.
- Keep chat data access scoped to the user's own assistant conversations. Do not silently use private human-to-human conversations as training data.

## Verification gates before implementation

1. Approve the exact v1 interaction: text-only first, or text plus voice from the first usable release.
2. Define what conversation context is retained, for how long, and how the user can clear it.
3. Establish an evaluation set for Persian question understanding, factuality, refusal behavior, and response quality.
4. Compare feasible inference options against the independence requirement and approved budget.
5. Threat-model prompt injection, data leakage, abuse, and account isolation.
6. Implement behind a feature flag on a non-production branch.
7. Test with synthetic/test accounts and non-sensitive sample questions before any production release.

## Release rule

This document records scope, not implementation completion. No AI assistant feature is considered built or released until its implementation, privacy controls, cost, and reproducible tests have been reviewed and explicitly accepted by the owner.
