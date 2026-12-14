# AI-DLC State Tracking

## Project Information

- **Repository** — Group22-CourseProject-INFO5940-FA26
- **Project type** — Greenfield
- **Start date** — 2026-11-21T21:06:20Z
- **Current stage** — Group 22 approved the PR #3 creation follow-up code and verification. The changes are in the local working tree. Type checking, the build, and 52 unit tests passed. The local browser verified the affected flows. An automated Playwright run remains pending because the launcher returned `spawn EPERM`. Start Race through results is scheduled for the next Construction work beyond US-01 through US-05.
- **Last completed stage** — Units Generation, approved by Group 22 on November 24, 2026.
- **Milestone review** — The [final A–E check](audit.md#final-milestone-check) is complete. Group 22 approved Inception and authorized publication to GitHub. Canvas submission is a separate team action.

## Workspace State at Kickoff

- **Existing application code** — No
- **Programming languages and build system** — None detected
- **Project structure** — README and AI-DLC setup files
- **Reverse engineering needed** — No
- **Workspace root** — Repository root (paths in this record are relative to it).

## Requirements Analysis

- **Intent** — Deliver Draw & Dash, a casual pet-racing web game with player-created pets and event-based AI commentary.
- **Request type and estimated scope** — New greenfield project spanning pet creation, race simulation, and narration.
- **Depth and complexity** — Standard depth, moderate complexity.
- **Approved inputs** — The team approved the [README](../README.md), [vision](../vision.md), and [technical environment](../technical-environment.md) on November 24, 2026.
- **Verification** — The [current clarification record](inception/requirements/requirement-verification-questions.md) consolidates the team's confirmed decisions and distinguishes deferred design work from unverified runtime facts. The [earlier seven answers](history/requirements/verification-at-resumption.md) are preserved as recorded at resumption.

## User Stories

- **Assessment** — [Execute User Stories](inception/plans/user-stories-assessment.md) for the player-facing creation, racing, and narration journeys.
- **Planning** — The team approved the [plan](inception/plans/story-generation-plan.md) on November 24, 2026, selecting player-journey organization and one casual-player persona across five creation situations. Design parameters and runtime checks remain open.
- **Generation** — The [14 user stories](inception/user-stories/stories.md) cover six parts of a round and map to [one casual-player persona](inception/user-stories/personas.md). Each story has observable acceptance criteria. The requirement index covers FR-01 through FR-09 and NFR-01 through NFR-06.
- **Artifact approval** — Group 22 approved the stories and persona on November 24, 2026, and authorized Workflow Planning. See the [audit record](audit.md#user-stories--artifact-approval).

## Execution Plan Summary

The [approved execution plan and workflow diagram](inception/plans/execution-plan.md#workflow-visualization) cover 14 named stages. All six selected Inception stages are complete. Group 22 approved the three Units Generation artifacts. Reverse Engineering was skipped for the greenfield project.

The approved Construction forecast selects Functional Design, NFR Requirements, NFR Design, Code Generation, and Build and Test. It skips Infrastructure Design because the approved local runtime needs no provisioned environment. Operations is a v1.0.1 placeholder. The November milestone stopped after explicit Units Generation approval and a rubric check. The team reports that it authorized the start of Construction on December 3, 2026. See the [December 10 reconciliation entry](audit.md#construction-reconciliation--team-scope-and-historical-clarification).

## Extension Configuration

| Extension | Enabled | Decided At |
| --- | --- | --- |
| Resiliency Baseline | No | Requirements Analysis, [current Q15](inception/requirements/requirement-verification-questions.md#question-15) |
| Security Baseline | No | Requirements Analysis, [current Q16](inception/requirements/requirement-verification-questions.md#question-16). Team security basics still apply. |
| Property-Based Testing | Partial | Requirements Analysis, [current Q17](inception/requirements/requirement-verification-questions.md#question-17). Core game calculations and data transformations, including applicable round-trips. |

## Stage Progress

### Inception

- [x] Workspace Detection
- Reverse Engineering skipped for the greenfield repository.
- [x] Requirements Analysis
  - [x] Validate verification answers, generate requirements for review, and reconcile the consolidated clarification record
  - [x] Receive explicit team approval of this requirements document
- [x] User Stories
  - [x] Record stage assessment and prepare the story generation plan
  - [x] Record and review both planning answers
  - [x] Obtain explicit plan approval
  - [x] Generate stories and persona, check coverage, and present them for review
  - [x] Receive explicit team approval of the generated stories and persona
- [x] Workflow Planning
  - [x] Check the approved inputs and assess scope, impact, and risk
  - [x] Document stage choices, workflow diagram, estimated timing, and review gates
  - [x] Record the team's execution plan approval
- [x] Application Design
  - [x] Prepare the checklist, propose the component handoffs, and present the two design questions
  - [x] Record and validate team answers on card corrections and prepared examples, and confirm the plan
  - [x] Generate and validate the five Application Design artifacts
  - [x] Obtain explicit team approval of those artifacts
- [x] Units Generation (artifacts approved)
  - [x] Prepare the decomposition plan, review the approved design dependencies, and present the ownership question
  - [x] Record and validate the team’s answer and obtain explicit plan approval
  - [x] Generate and check the unit definition, dependency matrix, and story map
  - [x] Obtain explicit team approval of the unit artifacts

### Construction in progress

- [x] Record the team's December 3 kickoff authorization and the December 5 proposal history.
- [x] Copy the original pet-creation activity into the shared audit. Keep the source area log.
- [x] Reconstruct the [Functional Design](construction/plans/u-01-functional-design-plan.md), [NFR Requirements](construction/plans/u-01-nfr-requirements-plan.md), [NFR Design](construction/plans/u-01-nfr-design-plan.md), and [code history](construction/plans/u-01-code-generation-plan.md) for US-01 through US-05.
- [x] Approve the reconstructed pet-creation records and the design for the six changes in option A.
- [x] Prepare the [affected-file plan](construction/plans/u-01-code-generation-plan.md#affected-file-plan-for-the-pr-2-amendment).
- [x] Approve the affected-file plan before generating code.
- [x] Run the approved plan and record [verification results](construction/u-01/code/pet-creation-summary.md#amendment-verification).
- [x] Record the team's [code review of the amended slice](construction/plans/u-01-pet-creation-code-review-questions.md).
- [ ] Complete the applicable stages across U-01.
- Infrastructure Design is skipped by the execution plan for the local deployment.
- [ ] Build and Test after U-01 implementation is complete.

### PR #3 follow-up

- [x] Inspect the active branch and identify the existing creation and Ready behavior.
- [x] Document the proposed requirements and their effect on the approved stories in the [requirements addendum](inception/requirements/pr3-follow-up-requirements.md).
- [x] Record explicit [requirements approval](inception/requirements/pr3-follow-up-requirements-questions.md) for Undo and step-specific creation errors.
- [x] Assess the story impact and prepare the [story update plan](inception/plans/story-generation-plan.md#pr-3-follow-up-story-plan).
- [x] Approve the story plan for the two creation changes.
- [x] Update the affected user stories.
- [x] Obtain [approval of the updated stories](inception/plans/story-generation-plan.md#question-4).
- [x] Prepare the [follow-up execution plan](inception/plans/execution-plan.md#pr-3-follow-up-execution-plan).
- [x] Approve the [follow-up workflow](inception/plans/pr3-follow-up-workflow-questions.md).
- [x] Prepare the [affected-file code-generation plan](construction/plans/u-01-code-generation-plan.md#affected-file-plan-for-the-pr-3-follow-up).
- [x] Approve the [code-generation plan](construction/plans/pr3-follow-up-code-generation-questions.md).
- [x] Implement and verify the follow-up on the active branch. [Verification results](construction/u-01/code/pet-creation-summary.md#pr-3-follow-up-verification)
- [x] Record [team code review approval](construction/plans/pr3-follow-up-code-review-questions.md).

## Handoff for the next context

Group 22 approved the [unit definition](inception/application-design/unit-of-work.md), [dependency matrix](inception/application-design/unit-of-work-dependency.md), and [story map](inception/application-design/unit-of-work-story-map.md). U-01 contains all 14 stories. PR #2 covers only US-01 through US-05.

The team selected [option A](construction/plans/pr2-pet-creation-review-questions.md) for the previous amendment and approved the [design](construction/plans/u-01-pet-creation-amendment-design-questions.md), [code-generation plan](construction/plans/u-01-pet-creation-code-generation-questions.md), and [amended code and verification](construction/plans/u-01-pet-creation-code-review-questions.md). Group 22 [approved the PR #3 follow-up](construction/plans/pr3-follow-up-code-review-questions.md) on `fix/pet-creation-review-fixes-dec10`. Commit and push the local follow-up to update PR #3. The full Playwright suite can be verified where its child processes can launch.

**Next Construction work beyond US-01 through US-05** — Implement [Start Race from Ready](inception/requirements/pr3-follow-up-requirements.md#construction-handoff--start-race-from-ready) within U-01. Carry the confirmed pet card and sprite into Session, run the race, and show the engine's finish order. Verify the complete journey in mock mode with a newly created pet and a prepared example.

Keep application code in the repository and AI-DLC documentation under `aidlc-docs/`. Use repository-relative paths and redact personal machine paths from audit quotes.
