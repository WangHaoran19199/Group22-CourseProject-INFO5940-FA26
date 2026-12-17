# U-01 quality requirements plan

**Scope** — US-01 through US-05. Reconstructed on December 10, 2026. The original Construction-stage approval is unverified.

- [x] Trace the applicable Inception quality requirements and the local environment to the pet-creation implementation.
- [x] Record current evidence for privacy, supported input, waits and cost, portability, and tests.
- [x] Document the installed stack and identify differences from the approved technical environment.
- [x] Record team review of the reconstructed requirements on December 10, 2026. The team retained the existing targets and accepted the use of `tsx`.

[Quality requirements](../u-01/nfr-requirements/nfr-requirements.md) · [Technology record](../u-01/nfr-requirements/tech-stack-decisions.md)

## Race and Session

**December 15, 2026 · NFR Requirements · individual approval recorded**

The [Functional Design review](u-01-race-session-functional-design-review-questions.md) closed with individual approval B. The four conditions in the [approval record](../../audit.md#race-and-session-individual-functional-design-approval) apply to this area of U-01. These questions propose measurable targets for the [demo round](../../inception/application-design/unit-of-work-story-map.md#race-and-session). The requester selected A for Q1–Q9 as [individual decisions](../../audit.md#race-and-session-individual-nfr-requirements-decisions). The requester approved both artifacts individually. Group 22 endorsement and shared Commentary details remain open. No measurements are claimed.

**Step 5 check.** All nine choices are clear and compatible. The presentation-window smoke check supplements the two required Chrome sizes. Hidden-tab recovery is separate from foreground frame measurements. The 15-second limit is a mock target pending coordination for live use. The two cheer rates use 1,100 matched groups, while pacing uses 4,400 races. Queued and boundary cases are extra. Expand to 500 seeds before proposing tuning changes. No clarification is needed.

[Individual approval of both artifacts](u-01-race-session-nfr-requirements-review-questions.md) · [NFR requirements](../u-01/nfr-requirements/nfr-requirements.md#race-and-session) · [Technology decisions](../u-01/nfr-requirements/tech-stack-decisions.md#race-and-session)

### Assessment plan

- [x] Trace the four Functional Design artifacts and US-06, US-07, US-11, US-13 and US-14 to [NFR-01 through NFR-06](../../inception/requirements/requirements.md#quality-requirements-and-constraints), the neighboring stories and the [execution plan](../../inception/plans/execution-plan.md#construction-forecast-for-december-16).
- [x] Assess capacity, responsiveness, availability, security, technology, reliability, maintainability and usability. Distinguish existing decisions from open targets.
- [x] Check the current testing dependencies and identify the PBT-09 evidence needed for the technology record.
- [x] Prepare and validate the embedded questions and present them for input.
- [x] Record and validate the nine individual answers and the measurement conditions. No clarification was needed.
- [x] Extend [NFR requirements](../u-01/nfr-requirements/nfr-requirements.md) with proposed thresholds, measurement conditions and responsibility for evidence.
- [x] Extend [technology decisions](../u-01/nfr-requirements/tech-stack-decisions.md) with the retained stack, mock boundaries, PBT-09 assessment and evidence gaps.
- [x] Validate both artifacts, review extension compliance and present the two-option NFR Requirements review.
- [x] Record [individual approval B](../../audit.md#race-and-session-individual-nfr-requirements-approval) of both artifacts before NFR Design.

### Existing constraints

| Area | Already established | Race and Session checks |
| --- | --- | --- |
| Usability and performance · NFR-01, NFR-02 | The [three-lane view](../u-01/functional-design/frontend-components.md#race-and-session) keeps the artwork recognizable and the player identifiable. Use keyboard and pointer controls, visible focus and reduced motion. A viewer can identify the reaction with speech muted and captions covered. Captions stay available during ordinary muted play. | Display coverage, frame intervals, visible input feedback and ranking delay. |
| Availability and reliability · NFR-01, NFR-02, NFR-03 | [Session](../u-01/functional-design/business-logic-model.md#race-and-session) waits for the opening before Go. A pending highlight cannot stop the race. The first terminal update publishes all places immediately. A failed required step names the operation and offers Restart. Back and Replay invalidate prior work. | Interrupted viewing, required waits and repeated-round evidence. No hosted uptime, failover or saved recovery. |
| Capacity and cost · NFR-03, NFR-05 | One active local round, one player and two bundled opponents. The [approved environment](../../../technical-environment.md) reserves $5 of $20 for rehearsal and the demo. One live highlight request at a time, with up to two per race in the estimate. Replay reuses the pet and makes no creation requests. | Repeated use on one laptop. No concurrent-player load target. Routine checks use mocks and fake speech with zero paid calls. |
| Security and privacy · NFR-04 | Keep the key on the loopback server. Retain disclosure, input validation, plain-text rendering, capture cleanup and session-only player data. Keep player and generated content out of diagnostics. [Commentary](../u-01/functional-design/domain-entities.md#shared-contracts) receives only the approved facts needed for its operations. | Evidence from synthetic inputs only. Inspect payloads, logs, browser storage and retired views. Keep actual artwork, transcripts, secrets and raw creation text out of commentary requests. |
| Technology and maintainability · NFR-03, NFR-06 | Use the [approved toolchain](../../../technical-environment.md#local-runtime-and-deployment) and [component boundaries](../../inception/application-design/unit-of-work-dependency.md#internal-handoffs). The same seeded inputs must reproduce the ordered facts and places despite different frame schedules and mock delays. | Keep deterministic evidence separate from visual and device checks. The [current mock launcher](../../../vite.config.ts) selects Pet mocks only. Race verification still needs a controllable Commentary substitute and fake speech. |
| Gameplay quality · NFR-01, NFR-06 | Use the [initial values and testable properties](../u-01/functional-design/business-rules.md#initial-playtest-values). Allow fresh replay seeds. No scripted winners, equal-win quota or forced finish time. | Measure pacing by race and cheer impact by matched group. Revisit tuning only with evidence and review. |

**Partial PBT.** The [manifest](../../../package.json) and [lockfile](../../../package-lock.json) specify fast-check 4.11.0 with Vitest 5.1.1. Existing [Pet tests](../../../tests/unit/pet-service.test.ts) use generated habit sets. Carry the TypeScript framework choice, domain generators, automatic shrinking and seed replay into the PBT-09 assessment. PBT-02, PBT-03, PBT-07 and PBT-08 apply later. The [extension configuration](../../aidlc-state.md#extension-configuration) disables the Resiliency and Security Baselines. NFR-04 remains binding.

### Cheer evidence at the player's finish

The proposed [snapshot](../u-01/functional-design/domain-entities.md#shared-contracts) uses `expired` when no boost started. That value alone cannot tell the first two cases apart. Check the player's ordered facts for this race up to their own crossing, even when the other two pets are still running.

| Outcome | Required evidence in the log | What UI and Commentary must be able to show |
| --- | --- | --- |
| Unused | No `cheer-accepted` and no cheer boost. Rejected attempts do not count. | The player finished without using Cheer. Do not credit a cheer. |
| Accepted without a boost | One `cheer-accepted` before the player's finish and no linked `boost-start`. | Acknowledge the press. Make clear that the pet finished before the boost began. Never credit acceleration. |
| Boost started | One acceptance and one linked `boost-start`, even if the finish cuts it short. | Identify actual boost time separately from chase. Do not infer that the cheer won the race. |

For a boundary example, compare an unused cheer with an accepted press at 29,993 ms for a racer crossing at 29,995 ms before the next 30,000 ms movement decision. A press exactly at the crossing is too late. A chase on its own never counts as a boost. Check all three cases in the live view, the completed record and mock Commentary inputs, including a delayed update that contains both acceptance and finish.

**Coordination remains open.** Agree on the representation of terminal outcomes, event keys, time precision, freshness, optional highlight failures, speech cutoffs, cleanup and shared fixtures with the Commentary developer. See the [pending items](../u-01/functional-design/domain-entities.md#items-for-commentary-confirmation). No answer here approves a shared interface or transfers Commentary or Speech ownership.

### How to respond

These fields preserve individual decisions for the assessment. Approval of the resulting artifacts is a separate step.

[1 · Display](#question-1) · [2 · Responsiveness](#question-2) · [3 · Interruptions](#question-3) · [4 · Required waits](#question-4) · [5 · Repeated play](#question-5) · [6 · Duration](#question-6) · [7 · Balance sample](#question-7) · [8 · Cheer impact](#question-8) · [9 · Evidence](#question-9)

## Question 1

Which desktop viewport sizes must pass the visual review?

Use the demo laptop's Chrome browser at 100% zoom. At each required size, check Ready, the widest lead, a queued cheer during chase, the finish and Results. Keep all three pets, the player marker, current cue, controls and caption area visible together during play. Repeat with reduced motion. Use a new drawing and a bundled example. Check keyboard focus and ask a viewer to identify the player and actions without narration.

A) **Recommended.** Require only 1280 × 720 and 1366 × 768 CSS pixels. This checks the reference layout and a common presentation size while leaving room for the original art. It keeps UI and caption testing focused on the laptop.

B) Also require 1024 × 640 CSS pixels. This covers a smaller browser window but leaves less room for cues and captions. Expect more layout work and checks for overlapping names.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 2

What must the player see promptly during a foreground race?

Use three full-speed mock rounds at 1280 × 720 on the demo laptop with a delayed highlight and recap. Measure each round from Go through the last finish. Record the 95th percentile of intervals between rendered frames and the largest gap. Measure input delivery to visible acknowledgment for Cheer and the first terminal update to visible places. Use a no-cheer round, an unblocked press and a queued press. Record the browser version and screen refresh rate. Publication stays synchronous. These limits measure visible feedback, never the wait for a boost or a recap.

A) **Recommended.** Aim for 60 frames per second. Require at least 95% of frame intervals to be at most 34 ms, no gap above 100 ms and both visible responses within 100 ms in every applicable trial. This allows occasional missed frames while preserving quick feedback. It leaves room for hand-drawn scenery and caption updates.

B) Require at least 95% of intervals to be at most 20 ms, no gap above 67 ms and both responses within 67 ms. This favors smoother tracking on a 60 Hz display. It may require simpler scenery and closer profiling of Canvas and caption updates.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 3

How should a brief switch away from the race affect elapsed game time?

A delayed frame in a visible tab must still process all intervening 20 ms game steps. Test a separate five-second hidden-tab interval during Racing. No new pause control is proposed. On return, show only current facts and never repeat a cue. Compare identical timed inputs on the same game clock. Measure interruption recovery separately from normal frame performance.

A) **Recommended.** Keep elapsed time running. Catch up when the page can render again, even if the race has finished. This follows the existing delayed-frame rule and avoids a second clock policy, but a player can miss a chance to cheer. Commentary must discard obsolete calls.

B) Exclude hidden time from movement and input eligibility. The player keeps the chance to cheer. This adds a visibility transition and requires joint handling of speech and pending lines. Confirm that behavior with Commentary before adopting it.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 4

What waiting limit should Race and Session propose for a required opening or recap?

Count real elapsed time from the active request, excluding the countdown. Show progress immediately, identify the operation and keep Back available. Recap waits never obscure places or block Race again. A current failure offers Restart. Test a late success and failure after retirement. Use a controlled mock for these limits. The live timeout and error ownership require coordination with Commentary and API. No changes to Pet timeouts, automatic paid retry or silent fallback.

A) **Recommended.** Show a longer-wait message at 5 seconds and treat a still-pending operation as failed at 15 seconds. This bounds a stalled demo and gives the player a quick exit. A slower live reply could be lost.

B) Show the message at 5 seconds and allow 30 seconds before failure. This tolerates slower replies but could double the length of the pre-race wait. Keep the same stale-response checks.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 5

How much repeated use should the module verification cover in one tab?

One cycle consists of a completed mock race, a replay started while its recap is pending and a second finish. Deliver an old response, a speech callback and a late error after replay. None may enter the new view. Also exercise Back during preparation, countdown and racing, plus separate restart cases for required creation, preparation and recap failures. Verify a fresh race ID, one new cheer, an empty initial log, no extra timer or listener activity and no obsolete output. Restart must also clear the prior pet, media and session.

A) **Recommended.** Require five consecutive cycles without a page reload, then the Back and restart cases. Ten finishes give repeated opportunities to detect old state with a short browser run. Check normal speed separately under Q2.

B) Require 25 consecutive cycles before the same Back and restart cases. Fifty finishes are more likely to expose gradual accumulation. This costs more test time or needs controlled time advancement for lifecycle checks.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 6

Which measured range should flag a pacing issue for review?

Measure simulated time from Go to the third crossing across the primary trials in Q7. Report additional lineups separately. Also report the median, 95th percentile and longest round. Preparation, countdown and recap do not count. Every racer must finish. Never end a race early to meet a target.

A) **Recommended.** Flag a median outside 28–33 seconds or fewer than 95% of rounds in 26–35 seconds. This leaves room for different habits and keeps the demo near 30 seconds. Review outliers with their event logs.

B) Flag any round outside 27–34 seconds. This is simpler to check and keeps demo length tighter, but unusual combinations can trigger more tuning reviews. Neither choice changes the initial speeds or durations.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 7

How many fixed seeds should the first balance review use for each matchup?

For the primary comparison use all 11 legal player habit sets against Pepper and Hoot, keeping opponents fixed. Separately check the actual example lineups and equal-setup controls with racer IDs rotated. Run four separate races per seed and lineup with the same player identity. Use no cheer, then a single press at 2, 15 or 27 seconds respectively. Where a habit activates, run a separate queued trial with its only press 100 ms into the first habit, provided the player is still racing. Report how many trials qualify. Include boundary fixtures separately. Ordinary replay still gets a fresh seed.

A) **Recommended.** Use 100 recorded seeds per matchup initially. This gives 4,400 primary trials before extra cases and keeps reruns manageable. Expand to 500 seeds before proposing any tuning change.

B) Use 500 recorded seeds per matchup from the outset. This gives 22,000 primary trials before extra cases and more observations for rare reversals. It takes longer to rerun. Both options use the pure simulation with no network or rendering.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 8

How should the evidence distinguish a useful cheer from a meaningful choice of timing?

For each matched seed and setup compare every press with no cheer, then compare the three fixed press times with one another. Count improvements and losses of place, wins gained or lost, finish-time differences and the fraction of setups where changing only press time changes the player's place. Split by habit set and by full boost, accepted without a boost, interrupted boost or no accepted cheer. Report the extra queued cases separately. Preserve representative seeds and watch for systematic advantages across racer IDs.

A) **Recommended.** Use two review triggers. Across equally weighted primary habit sets, flag fewer than 10% of seed-and-setup groups with a better place at any fixed press time than without cheering, or fewer than 5% with a different place between fixed times. These provisional signals help identify a weak effect without imposing a win quota. Inspect each habit set separately so an average cannot hide a disadvantage. Any tuning still requires review.

B) Use a descriptive first review without percentage thresholds. Show the same rates and include reproducible cases of changed and unchanged places, or explicitly record when none occur. This avoids a premature cutoff, but the first conclusion about meaningful impact requires judgment.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 9

What diagnostic evidence should verification keep for a failed mock race?

Use only authored synthetic inputs. In both options keep enough to repeat a failure, including fixture identity, engine seed, timed inputs, frame and mock delay schedules, revision and, for a property failure, the fast-check seed, path and minimized case. Check that production diagnostics never persist player content, raw race logs or generated text. Do not add remote telemetry.

A) **Recommended.** Keep a concise reproduction record and the first mismatching event or place in the local verification report. Recreate the full sequence on demand. This limits artifacts and makes review quick, but a teammate must rerun the case to inspect later events.

B) Also keep the complete synthetic ordered event sequence and expected standings for each distinct reproduced failure as a local test fixture. This makes cross-area comparison easier but adds fixture maintenance when the shared vocabulary changes.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Commentary and Audio

- [x] Review functional rules, evidence, deadlines and cost.
- [x] Retain one local player and two opponents, Chrome and loopback Express.
- [x] Confirm targets and stack before NFR Design.

### Question 10
A) Apply Session's 5 s progress and 15 s timeout to live required operations too. No automatic retry.
B) Revisit the Session contract.
X) Other (specify below).

[Answer]: A — Team approved to preserve the existing user experience.

### Question 11
A) Verify with mocks first, check actual audio and paid access separately.
B) Request a paid trial during development.
X) Other (specify below).

[Answer]: A — Team approved to preserve rehearsal funds.
