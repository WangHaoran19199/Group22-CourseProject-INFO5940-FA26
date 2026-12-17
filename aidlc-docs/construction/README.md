# Construction records

**Construction complete · December 17, 2026** — Group 22 [accepted Build and Test](plans/build-and-test-review-questions.md#question-1) after the presentation-device rehearsal. See the [final results](build-and-test/build-and-test-summary.md) and [open Cheer timing observation](build-and-test/build-and-test-summary.md#open-gameplay-limitation). The workflow ended here. Operations is permanently skipped.

## One unit, three lead areas

**U-01 means Unit of Work 01.** It covers the entire Draw & Dash browser game and its local Express server. Three team members each led one area. All three areas share the design files in [u-01/](u-01/) and contribute to one playable round. See the [unit definition](../inception/application-design/unit-of-work.md) and [14-story map](../inception/application-design/unit-of-work-story-map.md).

| Area and implementation summary | Lead | Stories |
| --- | --- | --- |
| [Pet Creation and Review](u-01/code/pet-creation-summary.md) | Wangxinzhu Zou | US-01–05 |
| [Race and Session](u-01/code/race-session-summary.md) | Kelan Mao | US-06, 07, 11, 13, 14 |
| [Commentary and Audio](u-01/code/commentary-summary.md) | Ken Li | US-08–10, 12 |

**Reviewers can skip [pet-creation/](pet-creation/).** This folder preserves the early Pet Creation and Review audit, draft design and first code plan for historical reference only. All 12 December 5 audit entries were copied into the [project-wide audit](../audit.md). The folder has no separate unit or pending approval. Use the shared records below for current decisions.

## Shared records

| Record | Purpose |
| --- | --- |
| [Shared audit](../audit.md) | Decisions, prompts, approvals, and results for the team workflow. Append new entries as the work happens and record earlier events with their original date and provenance when recovered. |
| [Shared state](../aidlc-state.md) | Approved scope, current stage, completed steps, and where the next session resumes. Use these two shared files when reviewing a branch and at merge. |
| [Construction plans](plans/u-01-functional-design-plan.md) | U-01 plans with checkboxes and links to the reviewed evidence. |
| [Functional design](u-01/functional-design/) | Player flow, rules, data and interface decisions for all three areas. |
| [Quality requirements](u-01/nfr-requirements/) and [quality design](u-01/nfr-design/) | Performance, data handling, testing and implementation decisions. The area summaries above record later corrections. |

The December 5 proposal used separate folders to reduce merge conflicts. The December 10 [reconciliation](../audit.md#construction-reconciliation--team-scope-and-historical-clarification) explains why Group 22 kept one shared audit and state file.

Use repository-relative paths in records. Redact personal machine paths when quoting audit input and use the file name alone for a private attachment.

## Reading the merged records

[PR #3 and PR #2](../audit.md#u-01-race-and-session-request-and-repository-preparation) reached `main` on December 14. The December 5 [area checklist](pet-creation/code-generation-plan.md), reconstructed design observations and original review prompts describe their respective revisions. Use the [shared plan](plans/u-01-code-generation-plan.md) and [verification history](u-01/code/pet-creation-summary.md) for the subsequent amendments. The merges establish code ancestry. The original December 5 pre-implementation approvals remain unverified.

## Shared code

Changes to the shared contracts and server setup affect multiple areas. Coordinate those changes with the team in focused pull requests.
