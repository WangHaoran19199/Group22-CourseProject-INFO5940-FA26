# U-01 functional design plan

**Scope** — Pet creation and review, US-01 through US-05. Reconstructed on December 10, 2026 from commit `2c20626`, the approved Inception artifacts, and the December 5 area record. The team reports that the proposed approach was shared on December 5. This plan records the reconstruction and current review. The date of any original design approval has not been established.

- [x] Trace all five stories to the approved requirements, the area record, and the implementation.
- [x] Describe the flow, business rules, exchanged data, and screen behavior. Include gaps found in PR #2.
- [x] Identify the current design choices for the approved amendment scope.
- [x] Record the team's review of the reconstructed functional design and the amendment choices on December 10, 2026.

[Behavior](../u-01/functional-design/business-logic-model.md) · [Rules](../u-01/functional-design/business-rules.md) · [Data](../u-01/functional-design/domain-entities.md) · [Screens](../u-01/functional-design/frontend-components.md) · [Review questions](u-01-pet-creation-amendment-design-questions.md)

## Race and Session

**December 15, 2026 · Individual Functional Design approval recorded**

The [requester](../../audit.md#race-and-session-individual-design-input) selected A for Q1–Q13 and requested the four artifacts for review. These are individual inputs only. The requester [approved the four artifacts individually](u-01-race-session-functional-design-review-questions.md) and authorized NFR Requirements. Group 22 approval and confirmation of shared details with Commentary remain outstanding.

**Step 5 consistency check.** All 13 answers are definite and compatible with the approved stories. Q4 separates normal replay with a fresh seed from verification with a fixed seed. Q6–Q8 separate immediate cheer acceptance from movement after due habits. Q9–Q10 keep camera and pose changes visual. Q11–Q13 distinguish Back to Ready, immediate replay and a full restart. No clarification of the answers is needed. Shared field names and highlight handling remain proposals for coordination.

**Additional direction.** Keep Q4–Q7 values provisional for playtesting. Compare seeds and habit combinations during later verification. Show feedback immediately and distinguish queued cheer, active boost and chase. Keep the full field and original sprites legible against hand-drawn scenery. Document sample events for a mock Commentary handoff and prioritize a complete local round.

[Functional Design review](u-01-race-session-functional-design-review-questions.md) · [Individual answers](#question-1) · [Shared contracts and mock exchange](../u-01/functional-design/domain-entities.md#shared-contracts)

This section continues [U-01](../../inception/application-design/unit-of-work.md) after the [Ready handoff](../../inception/requirements/pr3-follow-up-requirements.md#construction-handoff--start-race-from-ready). The December 10 checklist above covers pet creation only. The selected design guides this area. Tuning is provisional and shared field details await coordination.

**Review example.** Sam confirms Biscuit. At the snack, Biscuit dips and stops. Pepper passes. Sam cheers during the stop. When Biscuit moves again, the audience should be able to tell which movement came from chasing Pepper and which came from Sam. The engine must be able to explain that sequence even if the commentator is silent. Whether anyone passes or wins depends on the race.

### Plan checklist

- [x] Check the [story map](../../inception/application-design/unit-of-work-story-map.md#race-and-session), [acceptance criteria](../../inception/user-stories/stories.md#racing-and-commentary), [requirements](../../inception/requirements/requirements.md), [persona](../../inception/user-stories/personas.md), [execution plan](../../inception/plans/execution-plan.md#construction-forecast-for-december-16) and existing U-01 records.
- [x] Inspect the merged creation flow, artwork, habits, controls, test coverage and [call directions](../../inception/application-design/unit-of-work-dependency.md#internal-handoffs).
- [x] Identify decisions shared with Pet and Commentary and prepare the questions in this plan.
- [x] Collect all answers. Distinguish individual input from team decisions. Resolve unclear or conflicting answers in a clarification file before drafting.
- [x] Extend the [business logic model](../u-01/functional-design/business-logic-model.md) with the full round, simultaneous events, delayed responses, replay and restart.
- [x] Extend the [business rules](../u-01/functional-design/business-rules.md) with the selected parameters, ordering, validation, tie examples and a **Testable Properties** section.
- [x] Extend the [domain entities](../u-01/functional-design/domain-entities.md) with approved ownership, proposed fields, examples, lifetime boundaries and outstanding coordination items.
- [x] Extend the [frontend components](../u-01/functional-design/frontend-components.md) with screen hierarchy, inputs, state, navigation, feedback, validation, API boundaries and visual cues.
- [x] Validate all four artifacts against the five stories, neighboring stories, extension scope and shared contracts. Present the prescribed Functional Design review.
- [x] Record [explicit individual approval](../../audit.md#race-and-session-individual-functional-design-approval) of the four artifacts before NFR Requirements. The earlier 13 answers guided drafting only.

### Outcome checks for later verification

| Lead story | What a reviewer should observe |
| --- | --- |
| US-06 | Both a newly drawn pet and a prepared pet reach the same course. All three racers finish unaided in about 30 seconds. A zero-habit pet runs normally. Cover captions and mute sound to identify a reaction, then check that chase waits for the pause and is rechecked. |
| US-07 | Input before the start or after the player's finish cannot boost the pet. Try no cheer, two rapid attempts and a cheer during a pause. Compare the control, timed event and actual movement. |
| US-11 | Compare event order and all three places under identical inputs, different frame schedules and delayed commentary. The first terminal update clears chatter and shows the engine order immediately. |
| US-13 | Replay with the same confirmed card, original or generated sprite, opponents and sound preference. Check the new race identity, empty log and fresh cheer. Release the old recap and speech callback. Neither may change the new round. |
| US-14 | Fail an active required operation, including sprite creation, opening preparation and recap. Verify the named failure and restart. Keep the creation retry checks in US-03 and US-05. After restarting with an example, release a late success and a late failure from the old session. |

For later design, identify **invariants** for one effective cheer, non-overlapping habits, monotone positions, ordered events, reproducibility and a ranking containing each racer once. Check **round-trips** for any lossless transformations introduced. Use examples for player-visible behavior. Partial PBT makes PBT-01 advisory here. Carry PBT-02, PBT-03 and PBT-07 through PBT-09 to their applicable stages, including valid generators, shrinking, seed reporting and the current CI evidence gap. These are planned checks.

### Coordination before implementation

The [methods](../../inception/application-design/component-methods.md) and [orchestration](../../inception/application-design/services.md) establish responsibilities. Only the pet handoff below is already implemented as a shared domain type. The remaining rows are discussion proposals within those responsibilities. Agree on the event vocabulary, timing, identity, examples and error ownership with the Commentary developer before changing shared contracts. Highlight policy and speech remain with Commentary.

| Contract | Existing boundary and proposed detail for review |
| --- | --- |
| [ConfirmedPet](../../../src/shared/pet.ts) | Keep the existing session ID, revision, confirmed card and matching sprite. Reject abandoned confirmations. Keep artwork and visual motion with Session and UI. |
| RaceSetup | Session supplies Engine with race ID, exactly three stable racer IDs, player ID, validated habits, fixed course and optional seed. Use IDs even when names match. |
| RaceBrief | Give Commentary the race ID, racer IDs, display names, relevant confirmed habits and possible event cues. Exclude artwork, raw source, transcript and unneeded card details. |
| TimedInput | Bind each cheer to its active race and elapsed game time in milliseconds. Session buffers it and Engine decides acceptance. |
| RaceSnapshot | Report race ID, game time, phase, distance per racer, current visible effects, standings and cheer state. Keep display pixels out of Engine. |
| RaceEvent | Identify an event by race ID and sequence number. Include game time, kind, actors and applicable target, habit, prop or action. See [Q1](#question-1). |
| RaceUpdate | Deliver the same read-only snapshot and ordered new events to UI and Commentary. An empty event list is valid. Repainting or reading again must not retrigger a cue. |
| FinishRecord | After all three finish, supply race ID, racer IDs and names, official ordered results and the complete ordered log. Session publishes the order and calls Commentary finish once, without waiting for recap. |
| CommentaryView | Let Session read race-scoped captions with event references, sound state and safe operation errors. Use the existing [operation names](../../../src/shared/result.ts). The Commentary area owns text, highlight selection, freshness and Speech. |
| SessionPort | UI sends intents through dispatch and elapsed game time through advanceTo. It reads the current view and subscribes to changes, including a later recap. Session calls Pet, Engine and Commentary. UI never drives Engine directly. |

**Mock handoff to review.** Use [Biscuit](../../../src/browser/pet/examples.ts) with synthetic opponents. Agree on examples for a snack, a pass reversed during a pending highlight, a completed record, a delayed recap across replay and a required failure. Exercise the same `prepare`, `observe`, `finish`, `clearRace`, `setSound`, `read` and `subscribe` methods with a controllable fixture. Use mock responses and fake speech only. Do not call a paid provider.

### How to respond

The fields below transcribe the individual selections. The separate [review](u-01-race-session-functional-design-review-questions.md) records the subsequent individual approval and conditions to carry forward.

[Shared events](#question-1) · [Start](#question-2) · [Opponents](#question-3) · [Pacing](#question-4) · [Habits](#question-5) · [Chase](#question-6) · [Cheer](#question-7) · [Finish](#question-8) · [Course view](#question-9) · [Artwork](#question-10) · [Navigation](#question-11) · [Results](#question-12) · [Recovery](#question-13)

## Question 1

How should Engine describe overlapping events to UI and Commentary?

A) **Recommended.** Use explicit events for habit start and end, cheer acceptance, boost start and end, passes and finishes. Include both racers and their new places on a pass, with the relevant landmark on a habit. This gives both consumers the same explanation even when two passes occur between frames. It costs a few more event types.

B) Use generic action start/end events with a cause, plus cheer acceptance, pass and finish. This reduces event types but requires both consumers to interpret the same combinations of actions and causes.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 2

When should Session request the opening and start the race clock?

The merged [entry point](../../../src/browser/main.ts) leaves confirmation unhandled. The [creation view](../../../src/browser/ui/pet-creation-view.ts) still calls Pet directly and owns hash navigation. Both options keep creation edits available until Start, require the latest confirmed pair, ignore duplicate starts and route session actions through SessionPort.

A) **Recommended.** Place a red Start Race button beside a compact preview so it fits at 1280 × 720. One press locks the confirmed pair, starts preparation and shows the opening over a three-second countdown once ready. Begin racing at Go, independent of speech duration. This avoids preparing abandoned edits and adds a visible wait after Start.

B) Prepare on entry to Ready and enable Start Race after the opening appears. The clock starts on the player's press. This hides some wait but returning to edit may waste a request. Session must invalidate earlier preparations and coordinate sound activation.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 3

Who should race against the confirmed pet?

A) **Recommended.** Reuse the bundled examples. Start with Pepper and Hoot for a new pet or Biscuit. Substitute Biscuit for a matching example opponent when the player uses Pepper or Hoot. Match by example or artwork identity, label the human racer **You** and use distinct IDs for equal names. This needs little new art and showcases existing habits.

B) Use two dedicated bundled rivals with original artwork, one scratcher and one sleepyhead. A consistent cast simplifies briefing and avoids duplicate example art. It needs two more authored sprites and fixtures.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 4

How much variation should players see on replay?

Use the same movement rules for every racer. No race ID, display name, artwork, motion choice, frame rate or response latency should determine speed. Both proposals use a seed for pace and tiebreaks. The values are starting points for later playtesting.

A) **Recommended.** Try 300 course units at a base 10 units per second. Give all three racers the same seeded pace rule, varying independently by up to 4% every five game seconds. Use a fresh seed on replay and retain the seed in the in-memory setup for reproduction. Replays can surprise players, though a different cheer is harder to compare.

B) Use the same bounded pace rule but retain the seed for replay with the same pet. This isolates the cheer's effect and simplifies comparison. Unchanged play can repeat the same race. Both options still use a new race ID and empty log.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 5

Which initial habit timing should the four existing IDs use?

A) **Recommended.** Give each confirmed habit at most one activation per race. At 30% of the course, snack-stop pauses for 1.4 seconds. At 55%, post-scratch pauses for 1.2 seconds. At 75%, nap-slowdown halves pace for 2 seconds. An eligible chase-burst runs at 1.5 times pace for 2 seconds. These spaced landmarks allow more time to recognize reactions. Include these cues in the brief.

B) Keep the same landmarks, catalog and once-per-race limit. Use 0.8-second snack and scratch pauses, half pace for 1.2 seconds on a nap and 1.5 times pace for 1.2 seconds on a chase. Racers stay closer, but the audience and routine lines have less time to register each action.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 6

When should a chase become eligible, especially around a distraction?

A) **Recommended.** Check chase after the paired landmark effect ends, or from 30% if chase is the only habit. Trigger once when the nearest unfinished rival is ahead by at most 20 units. A simultaneous landmark takes priority. Recheck the gap when free. Biscuit can chase after eating even without a logged pass.

B) Arm chase on a real overtake after the start. Hold it during an active effect and recheck that the passing rival is still ahead within 20 units when free. Honor a simultaneous landmark first. This ties the burst to a logged pass, but an early pass can spend the chase before the snack. An invalidated pass grants no burst.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 7

How should a single cheer affect movement, including during a pause?

For both options, try a single native Cheer button with a visible used state. Pointer and keyboard activation share the same allowance. When multiple habits are due, use landmark order before rechecking chase. The first valid press spends the cheer even if the finish cuts the benefit short. Engine rejects repeat presses.

A) **Recommended.** Accept and timestamp the first valid press immediately, mark it used, and show Queued if a habit is active. After any due habits, apply a 1.4× speed boost for 1.5 seconds. Keep movement effects sequential, retain crossed landmarks for the next free moment and end effects at the finish. The reward is predictable, but the display and log must distinguish a queued cheer from the eventual boost.

B) Start the same 1.5-second cheer window at the press. Apply the 1.4× boost only during ordinary running. Time spent in a habit consumes the window. This rewards timing and avoids a queue, but a poorly timed cheer can have little effect. Distinguish a press from an actual gain in the log.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 8

How should the engine resolve close finishes?

For review with either option, use 20 ms game steps. Within each step, settle movement for all racers together. Record crossings and passes in time order, then end expired effects, accept valid input for the next interval and resolve the next effects. At equal times, use finish before pass, then stable racer IDs within each kind, respecting the chosen finish tiebreak. Ignore inputs at or after that racer's finish. Use Other to revise the ordering.

A) **Recommended.** Order crossings by the fraction of the simulation step needed to reach the line. For an exact tie use a reproducible seed-based draw independent of the human role. Show the tiebreak in Results and include it in the record. This reflects very close races but requires sub-step comparisons.

B) Treat crossings within the same game step as tied and apply the same seeded draw. This is easier to implement but may decide a very close finish by draw more often. Report the tiebreak to Results and Commentary.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 9

How should spectators follow all three racers with sound off and captions covered?

Keep the [creation screen's style](../../../src/browser/styles.css) in both layouts. Use heavy uppercase headings, cream paper, 3 px ink outlines, hard shadows, hand-drawn props, red primary actions and yellow habit badges. Reserve space outside the lanes for captions and sound status.

A) **Recommended.** Use a side view with three steady lanes, the player in the middle with a You marker, a camera that follows the pack and a small full-course progress strip. Keep all racers in frame, with the finish line anchored as they approach. Larger sprites and props make reactions easy to read. This requires camera bounds and a stable reduced-motion view.

B) Show the entire course from start to finish with three fixed lanes, prominent lane labels and a position marker per pet. No camera tracking is needed and distances are easy to compare. A small lead occupies fewer pixels and props need more spacing.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 10

How should the original artwork move and react?

A) **Recommended.** Keep the sprite proportional and intact. Give walk a small bob, hop a short arc, roll a rocking tilt and float a drift. At a habit, prioritize a dip toward a snack, a rocking scratch with marks on the post, drooping with Zs or a forward lean with speed lines. Use a separate cheer ring. More poses honor the reviewed motion without changing speed.

B) Keep the same prop and cheer cues with a single running bob for all four motion choices. This reduces animation work but the movement answer is less visible. Both options preserve the drawing and use static prop and pose cues in reduced-motion mode.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 11

Where should the browser Back button take the player after Start Race?

A) **Recommended.** Keep ordinary creation history through Ready. On Back from preparation, racing or results, return to Ready with the pet and sound preference, retiring the race and its pending work. A fresh Start allocates a new race. This preserves edits but requires guarding old history entries against resurrecting a retired race.

B) Treat leaving the round via Back as a full exit to fresh creation. Clear session data, invalidate callbacks and guard Forward. Simpler cleanup loses the pet, so explain this consequence before leaving. Explicit Restart always clears the session.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 12

How should the official finish and replay appear?

A) **Recommended.** Show three ordered rows with artwork, place, name, a You marker and a recap space. Have **Race again** start fresh preparation immediately and keep Restart distinct. One action returns to play while Commentary can still be pending. Session must invalidate that pending recap.

B) Show the winner above the other two ordered finishers and the recap space. Replay returns to a compact Ready view for another Start. This gives the player a pause and a second look at the card, at the cost of an extra action and layout. Preserve the same art and a separate Restart action.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 13

Where should a required AI failure and Restart appear?

Ignore superseded results. Restart retires the session and race IDs, releases capture, clears inputs, drafts, confirmed art and logs, stops timers and calls Commentary cleanup before offering fresh creation or an example. Only current required operations enter this flow. For review with either option, treat a missed optional live highlight as a skipped call while the race continues. Confirm that classification with the Commentary lead.

A) **Recommended.** Show a persistent, operation-specific alert beside the affected step, with Restart there. Preserve the existing creation retry action and input or edits. A failed opening prevents the clock starting. A failed recap leaves the ranking visible. This keeps context but needs consistent handling across screens.

B) Use one shared failure panel above the active view. Name the operation and offer Restart there, keeping retry controls accessible in creation and official places visible on recap failure. A common panel reduces duplication but draws attention away from the affected action.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Commentary and Audio

US-08, US-09, US-10 and US-12. Keep the race engine and Cheer balance unchanged. Both answers below are the Commentary lead’s selections, not a team sign-off.

- [x] Review the existing brief, snapshots, event sequence and finish record.
- [x] Select the trigger and the time limit for live commentary.
- [x] Specify preparation, event-driven lines, cancellation, speech and recap.
- [x] Review the four design sections and record approval or changes.

### Question 14

Which passes deserve the two live requests after the first two seconds?

A) Only when the player takes or loses first place. Keep both opportunities for player involvement.
B) Any change of leader.
C) Any first call, then reserve the second for the player.
X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A — Keep the focus on the player.
```

### Question 15

How long may a highlight remain current, provided the lead still holds?

A) Three seconds from the pass. Balance response time with accuracy.
B) Two seconds.
C) Four seconds.
X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A — Skip stale calls even when that means fewer highlights.
```
