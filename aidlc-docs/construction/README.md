# Construction records

Group 22 runs one AI-DLC workflow for U-01, the full Draw & Dash game. Pet creation and review is the lead area for US-01 through US-05. The team authorized Construction on December 3, 2026, as reported during the December 10 [reconciliation](../audit.md#construction-reconciliation--team-scope-and-historical-clarification).

| Record | Purpose |
| --- | --- |
| [Shared audit](../audit.md) | Decisions, prompts, approvals, and results for the team workflow. Append new entries as the work happens and record earlier events with their original date and provenance when recovered. |
| [Shared state](../aidlc-state.md) | Approved scope, current stage, completed steps, and where the next session resumes. Use these two shared files when reviewing a branch and at merge. |
| [Construction plans](plans/u-01-functional-design-plan.md) | U-01 plans with checkboxes and links to the reviewed evidence. |
| [Unit artifacts](u-01/code/pet-creation-summary.md) | U-01 design artifacts and code summaries for the work completed so far. |
| [Original pet-creation audit](pet-creation/audit-pet-creation.md) | Preserved supporting record from PR #2. The December 5 entries have been copied into the shared audit. |

The December 5 proposal used separate folders to reduce merge conflicts in the shared files. The team chose to use the shared audit and state as the official record while preserving the area notes and their history. Apply the same shared record when using a feature or amendment branch.

Use repository-relative paths in records. Redact personal machine paths when quoting audit input and use the file name alone for a private attachment.

## Reading the merged records

[PR #3 and PR #2](../audit.md#u-01-race-and-session-request-and-repository-preparation) reached `main` on December 14. The December 5 [area checklist](pet-creation/code-generation-plan.md), reconstructed design observations and original review prompts describe their respective revisions. Use the [shared plan](plans/u-01-code-generation-plan.md) and [verification history](u-01/code/pet-creation-summary.md) for the subsequent amendments. The merges establish code ancestry. The original December 5 pre-implementation approvals remain unverified.

## Shared code

Changes to the shared contracts and server setup affect multiple areas. Coordinate those changes with the team in focused pull requests.
