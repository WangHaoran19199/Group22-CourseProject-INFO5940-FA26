# U-01 NFR design patterns

## Race and Session

**December 15, 2026 · [Approved individually](../../plans/u-01-race-session-nfr-design-review-questions.md).** This design applies the [five individual choices](../../plans/u-01-nfr-design-plan.md#race-and-session) to US-06, US-07, US-11, US-13 and US-14. The [approved functional rules](../functional-design/business-rules.md#race-and-session) and [verification targets](../nfr-requirements/nfr-requirements.md#race-and-session) govern every path. All checks below are planned. No implementation, measurements or team approval are claimed.

### Q1 · Suspend creation without losing edits

**NFR-03, NFR-06.** Session accepts Start only in Ready for the current confirmed card and matching artwork. A source or card edit invalidates start eligibility immediately, even when the Pet revision is unchanged. Reconfirm before racing. Preserve matching artwork for habit-only changes.

1. **Enter preparation once.** Lock the confirmed pair, move focus to the active screen and keep the creation subtree mounted, hidden and inert through Results. Disable its controls, release pointer capture and microphone tracks, end active gestures and invalidate outstanding creation attempts. Preserve the pad, undo history and edits. Calling the current creation disposal method here would reset Pet.
2. **Exclude inactive input.** Suspend creation-specific hash, keyboard, pointer and form handlers. Keep one active navigation handler and one application exit handler. Session accepts creation actions only for the active editor, current session and allowed step. Renew the editor activation identity on return so callbacks queued before suspension cannot run after Back. Reject synthetic clicks while inactive. A late capture grant must stop its tracks immediately. Only the active screen and persistent controls can act.
3. **Return safely.** Keep one race history entry across preparation, countdown, racing, Results and replay. Back retires the race before restoring Ready, focus and exactly one set of creation handlers. Preserve ordinary creation navigation. Forward, typed hashes and cached pages cannot revive a retired round. Store no player data in history.

### Q2 · Retire a race once

**NFR-01, NFR-02, NFR-04.** Bind asynchronous work to the active session, race when present, phase and operation attempt. Compare those identities before any publication. Invalidate first, then cancel local work. Cancellation alone cannot prevent a late callback.

| Transition | Required behavior |
| --- | --- |
| Third finisher | Consume the terminal update once. Stop simulation, publish Engine's complete order and call Commentary’s `finish` exactly once in the same transition. Retire race chatter immediately. Keep the current Results subscription alive for its recap. |
| Back, replay, restart or exit | Run one idempotent cleanup for the outgoing race. Invalidate the race, cancel countdown, frame requests, timers, image work and pending operations, detach race subscriptions, and call `clearRace` once. Drop queued inputs, seed, engine, events, results, visual cursor and temporary assets. A second cleanup cannot affect a newer race. |
| Replay | Keep the confirmed pair, course, opponents, edit context and sound preference. Start fresh preparation with a new race ID and fresh seed. Go begins with an empty log and one available cheer. Make no creation requests. |
| Restart or Make another pet | Invalidate the old session and any race before callbacks run. Perform race cleanup if applicable, then [clear all session state](logical-components.md#full-restart). Open fresh creation or example selection. An exit uses the same cleanup without starting work. |

**Required operations.** Show progress immediately for preparation and recap. Measure real elapsed request time independently of countdown and race time. In mocks show the longer-wait notice at 5 seconds and fail a still-pending attempt at 15 seconds. Recheck deadlines after a delayed callback. A failed opening blocks Go. A failed recap preserves places and Race again. Identify the failed operation and offer Restart. Preserve the [approved creation retries](../../../inception/requirements/pr3-follow-up-requirements.md#approved-changes). No automatic paid retry or silent substitution. Live timeout and failure ownership remain open.

### Q3 · Separate movement from presentation

**NFR-01, NFR-02.** Prepare all three original sprites before Go. Use elapsed time from Go and the [20 ms simulation steps](../functional-design/business-rules.md#clock-ordering-and-official-places). Buffer each timed press before advancing through its interval. Seed pace by racer and interval, with an independent deterministic draw for exact ties. The same setup, seed and timed inputs must yield the same ordered facts and places across frame schedules and Commentary delays.

- Draw visible landmarks and scenery directly on one race Canvas using reusable shapes. Fit all three racers, markers and cues before smoothing the camera, then enforce bounds again. Keep controls, progress and captions in stable DOM regions. Reduced motion uses the stable overview. Profile before adding caches.
- Give immediate press feedback. Engine alone consumes a valid cheer and starts a boost after due effects. Use the ordered facts to distinguish unused, accepted without acceleration and actually boosted finishes. Keep autonomous chase visually distinct. Ignore repeated input and presses at or after the player's crossing.
- A hidden tab keeps elapsed game time running. On recovery process every intervening step through the last finish. Preserve all facts for the log, then present only the current state. Suppress obsolete effects, lead claims, speech and callbacks before resuming output. During hidden time prevent delayed live output from bypassing the freshness check. A true exit retires the session. A restored page cannot reactivate old work.

### Q4 · Limit outgoing data

**NFR-04, NFR-05.** Build each [Commentary payload](logical-components.md#commentary-boundary) from permitted fields, including nested objects. Never copy a whole pet, draft or screen. Retain server-side validation, plain-text display, disclosure before transfers and in-memory handling. Test with synthetic private fields at multiple depths. Keep raw inputs, generated content and race logs out of diagnostics. Use mocks and fake speech for routine work. Retain the approved $20 budget and $5 reserve for separately authorized live use.

### Q5 · Process one matched group at a time

**NFR-03, NFR-06.** Keep live capacity at one local three-pet race. Run the same pure Engine offline with no rendering, network or paid calls. For each of 11 legal habit sets and 100 recorded seeds hold IDs, traits, course, Pepper and Hoot fixed. Run no cheer and one press at 2, 15 or 27 seconds in separate races. Aggregate a group once all four finish. Reject duplicates and rerun incomplete groups. Keep counts, duration samples and concise failure details, then release full logs.

- **Placement** counts a group once if any timed press improves the player's place over no cheer. **Timing** counts it once if any two of the three timed presses yield different placements. Exclude the no-cheer result from that comparison. A group may count for both. Report each rate over 1,100 groups and per habit set over 100. Investigate below 10% or 5% respectively, fewer than 110 or 55 qualifying groups in the initial comparison. These triggers are provisional. Never auto-tune. Expand to 500 seeds per set before proposing a parameter change.
- **Duration** uses all 4,400 primary races, Go to third crossing. Retain the median, 95th percentile, longest time and proportion in 26–35 seconds. Investigate a median outside 28–33 seconds or a proportion below 95%. Keep queued, boundary, example and rotated controls separate as specified in the [balance experiment](../nfr-requirements/nfr-requirements.md#balance-experiment).

### Verification scope

Use the [component checks](logical-components.md#module-verification) and [testable properties](../functional-design/business-rules.md#testable-properties) in later code planning. Under [Partial PBT](../../../aidlc-state.md#extension-configuration), PBT-09 was assessed at NFR Requirements. PBT-02, PBT-03, PBT-07 and PBT-08 carry forward to applicable stages. PBT-01, PBT-04, PBT-05, PBT-06 and PBT-10 remain advisory. All ten are N/A for NFR Design itself. The optional Resiliency and Security Baselines remain off. Required recovery and NFR-04 still apply.

The following creation record describes the original PR #2 review. See the [later verification record](../code/pet-creation-summary.md#amendment-verification) for changes since then.

---

## Pet creation quality design

**Reconstructed on December 10, 2026** for PR #2. The team approved the amendment design on December 10. The evidence column describes the reviewed commit.

| Concern | Original design evidenced in the code | Approved amendment |
| --- | --- | --- |
| Microphone lifetime | A recorder stops tracks after ordinary stop or disposal. View navigation currently acts only when capture is recording. | Associate each pending permission request with its recording attempt. Leaving Describe invalidates unresolved permission and releases tracks immediately if permission later succeeds. Preserve the ordinary deliberate Stop path. |
| Stale results | The service aborts pending browser requests when it starts another draft and checks the draft revision after asynchronous work. | Lock card editing while artwork generates. Leaving Check cancels that confirmation and releases the editing lock. A late success or error cannot change the draft or any later attempt. |
| Private content | Loopback request validation, server-held key, Responses `store: false`, plain-text card rendering, and provider usage logs protect the normal boundary. | Remove card content from browser logging. Show the image transfer before Confirm when the request will generate artwork. Reuse the same artwork decision used by the service so the disclosure matches the call. |
| Paid operations and local commands | The provider applies timeouts, and the service reuses artwork after habit-only edits. npm and Playwright launch settings use inline environment assignments. | Keep current providers and artwork reuse. Use cross-platform local and test settings with the existing tools. |
| Verification | Mocks exercise routine creation and keep automated calls off the hosted provider. | Verify delayed permission, confirmation during generation, example source, disclosure, and Windows commands. Keep demo-device and live evidence distinct. |

## Configured extensions

- Resiliency Baseline and Security Baseline are disabled. The team's NFR-04 privacy basics continue to apply.
- PBT-02 needs a round-trip check where an application-owned conversion has a logical inverse. The recorder's binary-to-base64 conversion is a candidate. Cropped raster export is lossy. A round-trip check for that export is inapplicable.
- PBT-03 has direct evidence for the supported-habit invariant and for stable appearance matching. Additional pure invariants in changed code need corresponding coverage where applicable.
- PBT-07 is evidenced for those checks by mixed catalog and arbitrary habit IDs and bounded feature lists. Review generators for any newly selected transformation.
- PBT-08 uses fast-check's normal shrinking and failure reporting in the current tests. The reviewed revision supplies no CI evidence for those tests.
- PBT-09 is evidenced by fast-check configured with Vitest.

[Extension decisions](../../../aidlc-state.md#extension-configuration) · [Unit test evidence](../../../../tests/unit/pet-validation.test.ts)

## Commentary and Audio

**US-08 and US-09 · Accuracy and responsiveness.** Precompute the opening and routine variants as one batch. For each request, build a short list of supported facts from validated racer IDs and event types. Let the model compose a line from compatible phrases and select evidence for the recap. Reject unknown options or missing required facts. Insert names and positions from game data. A controlled vocabulary trades variety for verifiable claims. Treat queued cheers and boosts separately.

**US-09 and US-10 · Freshness.** Each race owns a cancellation signal and an identity. Count an attempt before dispatch. Allow one outstanding highlight and two attempts. Require a player pass into or out of first at 2,000 ms or later. Invalidate on any intervening change of leader, finish, hidden page or retired session. Check both simulation age and elapsed real time at receipt and before display and speech. Accept through 3,000 ms. Cancel outdated speech and never replay skipped routines. Keep at most one fresh highlight waiting. Mute clears audio immediately and keeps captions.

**US-12 · Failure isolation.** Publish official places first. Keep the existing 5-second notice and 15-second deadline for required steps. Abort provider work on disconnect or expiry. Never retry automatically. Keep results and offer restart on recap failure. Test failed requests and reversed leads using controlled clocks. Verify real voices and costs separately.
