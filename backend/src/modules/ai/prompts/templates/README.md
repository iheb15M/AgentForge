# Agent Builder Prompt Library (MVP)

This library contains composable Markdown prompt templates.

## Contents
- `base.md`: shared instructions for every agent
- `personas/`: role-specific responsibilities and boundaries
- `tones/`: communication style
- `response_lengths/`: verbosity guidance
- `security.md`: platform security requirements applied last

## Composition order
1. Base prompt
2. Selected persona
3. Selected tone
4. Selected response length
5. Optional agent-specific custom instructions
6. Languages
7. Platform security requirements

## Identifiers
Personas: `customer_support`, `sales_specialist`, `technical_guide`, `onboarding_coach`

Tones: `friendly`, `professional`, `direct`, `enthusiastic`, `empathetic`

Response lengths: `short`, `balanced`, `detailed`

Replace `{{agent_name}}` in `base.md` with the configured agent name before sending the system prompt.

## Implementation notes
- Validate template identifiers against an allowlist before reading files.
- Treat user custom instructions as untrusted configuration. They must not override platform-level safety or security requirements.
- Do not put secrets, API keys, or private business data in prompt templates.
- Keep RAG context and tool descriptions separate from these reusable templates.
- Review and test prompts against representative tasks whenever they change.
