# Construction records (proposal for parallel work)

**Status:** Proposed by Wangxinzhu Zou on 2026-12-05 with the pet-creation pull request. Needs Group 22 approval. The Inception records say Construction requires a separate team authorization; this pull request asks for it.

## Why

`aidlc-docs/audit.md` and `aidlc-docs/aidlc-state.md` are single shared files. If three areas edit them on separate branches, every merge conflicts. U-01 is one unit, but its Construction work is split across the three lead areas from the [unit of work](../inception/application-design/unit-of-work.md).

## Rules

| File | Who writes it | How |
|---|---|---|
| `aidlc-docs/audit.md` | Merge owner (Kelan) | When an area's pull request merges, append that area's audit entries. Never edited on feature branches. |
| `aidlc-docs/aidlc-state.md` | Kelan | Overall stage progress only. |
| `aidlc-docs/construction/<area>/` | The area lead | Functional design notes, code generation plan with checkboxes, code summary. |
| `aidlc-docs/construction/<area>/audit-<area>.md` | The area lead | Same entry format as `audit.md`. Append only. |

Area folders: `pet-creation/`, `race-session/`, `commentary-speech/`.

## Telling an AI assistant

The repository's `AGENTS.md` and `CLAUDE.md` load the AI-DLC workflow. When starting a coding session on a feature branch, add:

> Follow AI-DLC for Construction of my area only (`<area>`). Write audit entries to `aidlc-docs/construction/<area>/audit-<area>.md` and plans to `aidlc-docs/construction/<area>/`. Do not edit `aidlc-docs/audit.md` or `aidlc-docs/aidlc-state.md`.

## Shared code

Changes to `src/shared/` or `src/server/app.ts` affect every area. Announce them in the group chat and keep them in small pull requests.
