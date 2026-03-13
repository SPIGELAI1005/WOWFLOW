# AI_GUARDRAILS

## Allowed AI usage

- AI can assist with ideation, summarization, implementation support, and test drafting.
- Human review is mandatory for architecture, security-critical logic, and release decisions.

## Prompt and automation rules

- Keep prompts scoped to relevant files and requirements.
- Do not expose confidential, customer, or personal data to unapproved tools.
- Store repeatable prompts and review checklists in repository documentation.

## Human checkpoints

- Gate decisions require explicit human approver identity and rationale.
- AI-generated output must be reviewed before merge/release.
- Fallback manual operation must be defined for critical processes.

## Transparency

- Users should see that AI suggestions require review.
- Accountability remains with WOW Owner and WOW Developer.
