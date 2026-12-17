# AI-DLC State Tracking

## Project Information

- **Repository** — Group22-CourseProject-INFO5940-FA26
- **Project type** — Greenfield
- **Start date** — 2026-11-21T21:06:20Z
- **Current stage** — Workflow complete. Group 22 [accepted Build and Test](construction/plans/build-and-test-review-questions.md#question-1) on December 17, 2026. Construction closed with U-01, the only unit, on `main` at `b0766bc`. Operations is permanently skipped.
- **Open observation** — [Cheer timing](construction/build-and-test/build-and-test-summary.md#open-gameplay-limitation) changed placement in only 0.96% of matched groups, below the 5% investigation threshold. The team accepted the existing gameplay values.
- **Last completed Inception stage** — Units Generation, approved by Group 22 on November 24, 2026.
- **Latest area review** — The team accepted the PR #5 correction in [Question 3](construction/plans/pr5-follow-up-code-review-questions.md#question-3), answer B. The follow-up commit is `8632019`.
- **Latest pull request review** — The team reported both [PR #5 checks](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/5/checks) passed and informed the merge decision. Git confirms `feature/commentary-audio` merged into `main` at `b0766bc` with the same tree as `8632019`.
- **Prior team Construction review** — Group 22 approved the [PR #3 creation follow-up](construction/plans/pr3-follow-up-code-review-questions.md) on December 14. The [verification record](construction/u-01/code/pet-creation-summary.md#pr-3-follow-up-verification) reports 52 passing Vitest tests, type checking, build and local browser checks. Its Playwright run stopped at `spawn EPERM` before browser execution.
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
- **Planning** — The team approved the [plan](inception/plans/story-generation-plan.md) on November 24, 2026, selecting player-journey organization and one casual-player persona across five creation situations. The [December 17 documentation review](inception/plans/inception-documentation-review.md) traces accepted design decisions and remaining evidence limits back to Inception.
- **Generation** — The [14 user stories](inception/user-stories/stories.md) cover six parts of a round and map to [one casual-player persona](inception/user-stories/personas.md). Each story has observable acceptance criteria. The requirement index covers FR-01 through FR-09 and NFR-01 through NFR-06.
- **Artifact approval** — Group 22 approved the stories and persona on November 24, 2026, and authorized Workflow Planning. See the [audit record](audit.md#user-stories--artifact-approval).

## Execution Plan Summary

The [approved execution plan and workflow diagram](inception/plans/execution-plan.md#workflow-visualization) cover 14 named stages. All six selected Inception stages are complete. Group 22 approved the three Units Generation artifacts. Reverse Engineering was skipped for the greenfield project.

The approved Construction forecast selects Functional Design, NFR Requirements, NFR Design, Code Generation, and Build and Test. It skips Infrastructure Design because the approved local runtime needs no provisioned environment. On December 17 the team designated Build and Test as the final stage. Stop after review and do not open Operations. The November milestone stopped after explicit Units Generation approval and a rubric check. The team reports that it authorized the start of Construction on December 3, 2026. See the [December 10 reconciliation entry](audit.md#construction-reconciliation--team-scope-and-historical-clarification).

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

### Construction complete

- [x] Record the team's December 3 kickoff authorization and the December 5 proposal history.
- [x] Copy the original pet-creation activity into the shared audit. Keep the source area log.
- [x] Reconstruct the [Functional Design](construction/plans/u-01-functional-design-plan.md), [NFR Requirements](construction/plans/u-01-nfr-requirements-plan.md), [NFR Design](construction/plans/u-01-nfr-design-plan.md), and [code history](construction/plans/u-01-code-generation-plan.md) for US-01 through US-05.
- [x] Approve the reconstructed pet-creation records and the design for the six changes in option A.
- [x] Prepare the [affected-file plan](construction/plans/u-01-code-generation-plan.md#affected-file-plan-for-the-pr-2-amendment).
- [x] Approve the affected-file plan before generating code.
- [x] Run the approved plan and record [verification results](construction/u-01/code/pet-creation-summary.md#amendment-verification).
- [x] Record the team's [code review of the amended slice](construction/plans/u-01-pet-creation-code-review-questions.md).
- [x] Complete the applicable per-unit design and Code Generation stages across U-01 (14 stories).
- Infrastructure Design is skipped by the execution plan for the local deployment.
- [x] Complete [Build and Test](construction/build-and-test/build-and-test-summary.md) and record final team review. End the workflow here.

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

### Race and Session within U-01

- [x] Verify [both merges](audit.md#u-01-race-and-session-request-and-repository-preparation), synchronize `main` by fast-forward, check for overlapping work and branch locally.
- [x] Load previous artifacts and inspect the confirmed-pet handoff, Ready view, current tests and approved story boundaries.
- [x] Functional Design for US-06, US-07, US-11, US-13 and US-14. Individual approval only.
  - [x] Prepare the [plan and questions](construction/plans/u-01-functional-design-plan.md#race-and-session) including [shared contracts for review](construction/plans/u-01-functional-design-plan.md#coordination-before-implementation).
  - [x] Record and validate Q1–Q13 as individual selections. No answer required clarification.
  - [x] Extend and validate the four U-01 Functional Design artifacts for review.
  - [x] Record [individual approval B](audit.md#race-and-session-individual-functional-design-approval) before NFR Requirements.
- [x] NFR Requirements and Technology Stack Decisions for Race and Session. Individual approval only.
  - [x] Assess the approved area design against NFR-01 through NFR-06, the local stack and PBT-09.
  - [x] Prepare and validate the [NFR plan and questions](construction/plans/u-01-nfr-requirements-plan.md#race-and-session).
  - [x] Validate [Q1–Q9 and the measurement conditions](audit.md#race-and-session-individual-nfr-requirements-decisions) as individual input. No clarification needed.
  - [x] Extend and validate the [quality requirements](construction/u-01/nfr-requirements/nfr-requirements.md#race-and-session) and [technology decisions](construction/u-01/nfr-requirements/tech-stack-decisions.md#race-and-session). PBT-09 is satisfied for framework selection.
  - [x] Record [individual approval B](audit.md#race-and-session-individual-nfr-requirements-approval) of both artifacts before NFR Design.
- [x] NFR Design for Race and Session. Individual approval only.
  - [x] Analyze the approved requirements, technology stack, prior designs and current Ready integration.
  - [x] Prepare and validate [one batch of five design questions](construction/plans/u-01-nfr-design-plan.md#race-and-session).
  - [x] Validate [Q1–Q5 as individual decisions](audit.md#race-and-session-individual-nfr-design-decisions). No clarification needed.
  - [x] Extend [NFR design patterns](construction/u-01/nfr-design/nfr-design-patterns.md#race-and-session) and [logical components](construction/u-01/nfr-design/logical-components.md#race-and-session). Validate coverage of the approved targets.
  - [x] Record [individual approval B](audit.md#race-and-session-individual-nfr-design-approval) of both documents before the infrastructure applicability check.
- [x] [Reassess Infrastructure Design](audit.md#race-and-session-infrastructure-design-applicability). Retain SKIP for the existing browser and loopback Express runtime.
- [x] Code Generation Part 1, including explicit approval of the complete affected-file plan.
  - [x] Review design readiness, story map, workspace paths, interfaces and verification obligations.
  - [x] Prepare and check the [18 steps](construction/plans/u-01-code-generation-plan.md#execution-sequence), [32 affected files](construction/plans/u-01-code-generation-plan.md#affected-files), [story mapping](construction/plans/u-01-code-generation-plan.md#story-completion), [Partial PBT plan](construction/plans/u-01-code-generation-plan.md#pbt-compliance) and [approval question](construction/plans/u-01-race-session-code-generation-questions.md).
  - [x] Record [individual approval B](audit.md#race-and-session-individual-code-generation-plan-approval) for all 32 files, 18 steps and module checks.
- [x] Code Generation Part 2, module verification and code review for Race and Session. Individual approval only.
  - [x] Implement and check the [five lead stories](construction/plans/u-01-code-generation-plan.md#story-completion) using mocks. Record verification limits in the [area summary](construction/u-01/code/race-session-summary.md).
  - [x] Record individual review A and the [requested correction](audit.md#race-and-session-individual-code-review-request-for-changes).
  - [x] Reproduce diverging events and mock captions at 9,220 ms and a generated rival case at 8,760 ms.
  - [x] Correct and verify same-boundary Cheer ordering in Engine and mock observations.
  - [x] Repeat the [module checks](construction/u-01/code/race-session-summary.md#cheer-at-a-habit-boundary) and return the corrected code for review.
  - [x] Record [Question 2, individual approval B](construction/plans/u-01-race-session-code-review-questions.md#question-2) of the correction and module verification with limitations.

### Race and Session delivery for team review

- [x] Record [delivery authorization](audit.md#race-and-session-pull-request-authorization) after individual module approval.
- [x] Check the remote base and review the 32 project files and 21 workflow records. Exclude unrelated images and local artifacts.
- [x] Commit and push [the verified implementation](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/commit/9af45ad88be3a3569ac9057aaebc57cb9f56436f) to origin on `feature/race-session`.
- [x] Open non-draft [PR #4](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/4) to `main`. The [quality job](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/actions/runs/49488898281) passed on `9af45ad`. See the [delivery record](audit.md#race-and-session-pull-request-opened) and [latest checks](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/4/checks).
- [x] Receive team review. PR #4 merged at `2b9d536`. Preserve existing gameplay values.

### Commentary and Audio within U-01

- [x] Review the handoff and record the lead’s two highlight choices in the [plan](construction/plans/u-01-functional-design-plan.md#commentary-and-audio).
- [x] [Functional Design approved by team via Ken](construction/plans/u-01-commentary-functional-design-review-questions.md).
- [x] Team approved NFR Requirements via Ken.
- [x] Team approved NFR Design via Ken. Infrastructure Design remains skipped for local deployment.
- [x] Team approved the complete commentary plan.
- [x] Implement US-08, US-09, US-10 and US-12. See [verification limits](construction/u-01/code/commentary-summary.md).
- [x] Team approved Commentary and Audio code through Ken. Keep the remaining checks open.
- [x] Review the [caption correction](construction/u-01/code/commentary-summary.md#technical-review-of-91eed11) and retain open verification checks.
- [x] Confirm submission of [PR #5](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/5) and [both successful checks](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/5/checks) at `6837f10`.
- [x] Review the branch against US-08–10 and US-12 and record [reproductions and verification limits](audit.md#pr-5-review-findings).
- [x] Record the [team decision](audit.md#pr-5-follow-up-scope-decision) to address all four findings and prepare the [six-step patch plan](construction/plans/u-01-code-generation-plan.md#pr-5-commentary-follow-up).
- [x] Record [team approval A for the complete implementation sequence](construction/plans/pr5-follow-up-code-generation-questions.md).
- [x] Implement all four findings, add regressions and record the [patch results](construction/u-01/code/commentary-summary.md#pr-5-follow-up).
- [x] Address review A. The [local retry](construction/u-01/code/commentary-summary.md#pr-5-verification-retry) passed all 32 Chrome tests, including both viewports, all 132 Vitest tests, type checking and the production build.
- [x] Record [Question 2](construction/plans/pr5-follow-up-code-review-questions.md#question-2). Review A reports a missing final Cheer sentence during recap playback.
- [x] Correct recap playback under US-10 and US-12, record [verification and limitations](construction/u-01/code/commentary-summary.md#pr-5-recap-playback-correction) and return for [Question 3](construction/plans/pr5-follow-up-code-review-questions.md#question-3).
- [x] Record acceptance, patch `8632019`, team-reported CI passes and [PR #5](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/5) merge at `b0766bc`.

### Build and Test · final stage

- [x] Reconcile all 14 stories, three merged areas and the single unit with the approved map.
- [x] Prepare [build](construction/build-and-test/build-instructions.md), [unit and property](construction/build-and-test/unit-test-instructions.md), [integration](construction/build-and-test/integration-test-instructions.md) and [performance](construction/build-and-test/performance-test-instructions.md) instructions.
- [x] Record local build, seeded tests, HTTP checks, two mock browser rounds, balance results, local launch limits and team-reported CI in the [summary](construction/build-and-test/build-and-test-summary.md).
- [x] Record the [presentation-device pass and final approval B](construction/plans/build-and-test-review-questions.md), including live OpenAI access, microphone permission, performance and limits of the qualitative report.
- Operations is permanently skipped by team decision. End the workflow at Build and Test.

## Handoff for the next context

Group 22 approved the [unit definition](inception/application-design/unit-of-work.md), [dependency matrix](inception/application-design/unit-of-work-dependency.md), and [story map](inception/application-design/unit-of-work-story-map.md). U-01 contains all 14 stories. PR #2 covers only US-01 through US-05.

The team selected [option A](construction/plans/pr2-pet-creation-review-questions.md) for the previous amendment and approved the [design](construction/plans/u-01-pet-creation-amendment-design-questions.md), [code-generation plan](construction/plans/u-01-pet-creation-code-generation-questions.md), and [amended code and verification](construction/plans/u-01-pet-creation-code-review-questions.md). Group 22 [approved the PR #3 follow-up](construction/plans/pr3-follow-up-code-review-questions.md) on `fix/pet-creation-review-fixes-dec10`. On December 14, [PR #3](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/3) merged into `feature/pet-creation` at `ff9f6f8` and [PR #2](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/2) merged that head into `main` at `c9283fc`. Publication of the earlier Pet changes is complete. Carry forward the automated browser regression check.

**Code Generation Part 2** — Step 16 is complete for Race and Session. [Individual approval B](audit.md#race-and-session-individual-code-review-approval) closed the event-order correction. Keep the current gameplay parameters unchanged. The [correction verification](construction/u-01/code/race-session-summary.md#cheer-at-a-habit-boundary) covers identical event and mock output, 89 passing Vitest checks, a final 28/28 Chrome pass after two initial failures before simulation and unchanged 100- and 500-seed comparisons. The [timing and balance findings](construction/u-01/code/race-session-summary.md#interpretation) require review before changing provisional parameters. The first profile included a long frame. Exact live visible ranking latency, the presentation setup and the cause of the two early browser failures remain unconfirmed. The first [PR quality run](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/actions/runs/49488898281) passed after module approval. The [subsequent delivery authorization](audit.md#race-and-session-pull-request-authorization) covers a commit, a push to the feature branch and a non-draft pull request to main. That authorization was limited to PR delivery. The subsequent review and merge are recorded above.

**Final handoff** — The [Build and Test summary](construction/build-and-test/build-and-test-summary.md) records the accepted results, evidence limits and open Cheer timing observation. Earlier checks describe their specific revisions. There is no next stage.

Keep application code in the repository and AI-DLC documentation under `aidlc-docs/`. Use repository-relative paths and redact personal machine paths from audit quotes.
