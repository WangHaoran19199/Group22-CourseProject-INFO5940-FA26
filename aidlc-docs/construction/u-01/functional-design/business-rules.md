# U-01 business rules

## Race and Session

**December 15, 2026 · [Individual Functional Design approval](../../plans/u-01-race-session-functional-design-review-questions.md).** Based on the [individual selections](../../plans/u-01-functional-design-plan.md#race-and-session). Group 22 approval and Commentary coordination remain open. Gameplay values are provisional. The earlier [pet creation record](#pet-creation-rules) follows this design.

### Entry and pacing

1. Start only from the current confirmed pair. Use the [Pet catalog](../../../../src/shared/pet.ts) with zero to two distinct, supported habits per racer. Reject invalid setups before Go, including missing artwork, unknown habits, duplicate racer IDs or the wrong number of participants. Name collisions are valid. A correction or stale confirmation cannot start a race.
2. Use one player and two [bundled rivals](../../../../src/browser/pet/examples.ts). Default to Pepper and Hoot. For Pepper use Biscuit and Hoot. For Hoot use Pepper and Biscuit. Check the active example identity or matching bundled artwork, never the typed name. Session can retain the example source ID separately. Keep the submitted artwork unchanged.
3. All racers travel the same 300 units. Base pace is 10 units per second. Every five seconds of **game time**, starting at Go, each racer receives independent seeded variation within ±4%. Multiply that interval's pace by the active effect. A pause adds no distance. Race until all three finish. Thirty seconds is a target, never a forced cutoff.
4. Replaying normally draws a fresh seed. Verification can supply the original seed. Keep seeded pace decisions stable by racer and five-second interval. Use a separate deterministic draw for exact finish ties. Race IDs, artwork, name, motion style, player status, screen updates and provider timing must never choose pace or winners. No catch-up adjustment or scripted placing.

### Initial playtest values

| Cause | Eligibility | Movement | End condition |
| --- | --- | --- | --- |
| `snack-stop` | First reach or pass 90 units (30%) | Pause at the snack | 1,400 ms |
| `post-scratch` | First reach or pass 165 units (55%) | Pause by the scratching post | 1,200 ms |
| `nap-slowdown` | First reach or pass 225 units (75%) | 0.5× pace | 2,000 ms |
| `chase-burst` | A qualifying unfinished rival is ahead | 1.5× pace | 2,000 ms |
| Player cheer | First valid timed press, after due habits | 1.4× pace | 1,500 ms |

Each equipped habit starts at most once. A racer has at most one movement effect at a time. Save crossed landmarks during another effect, then resolve them by course distance. No habit is required to finish.

**Chase.** With a paired landmark habit, wait until that effect ends. With chase alone, start checking at 90 units. At each free decision point, find the nearest unfinished rival strictly ahead and no more than 20 units away. Zero gap fails, exactly 20 qualifies. Resolve equal gaps by stable racer ID. If nobody qualifies, check again later. A past pass alone gives no entitlement. Once started, the burst lasts its duration or until the chaser finishes. Record its target at onset even if that target later falls behind.

**Cheer.** The first valid press during Racing and before the player's crossing consumes the allowance. Give immediate feedback, even during a pause. Record acceptance separately from any movement. A due landmark or eligible chase takes priority. If occupied, retain one queued cheer and start its full duration at the next free opportunity. A landmark crossed during the boost waits. Ignore repeats, stale races, invalid times and post-finish inputs. Finish cancels any remaining queue and cuts short active motion. A press without a boost-start event earns no claim of acceleration.

### Clock, ordering and official places

The following timing conventions make Q1, Q7 and Q8 testable. They were included in the individual approval. Shared time representation still needs Commentary confirmation.

1. At Go return a zero-time snapshot with an empty log. Advance in 20 ms game steps, completing every intervening step even after a delayed frame. Buffer inputs in game-time order, preserving capture order on equal timestamps. Do not rewind a committed interval. Calls at the same time must never duplicate an event.
2. Move all unfinished racers from the same prior state. Distance gained equals effective pace times elapsed seconds. Bound distance at 300. Evaluate passes and finishes inside the step from the travel paths. A pass needs a real reversal of relative order. Separating from the starting tie, drawing level, lane order and post-finish motion do not count. Preserve the last strict order through equality. When racers are still level at a step boundary, wait for a strict reversal before logging a pass. Timestamp that reversal at the first boundary showing the new order to avoid inserting an event into a published interval.
3. Merge within-step events in time order. A valid cheer carries its actual press time. The first movement decision at or after that instant uses the next available step boundary. A pre-finish press may be accepted yet have no time left for movement. A press at 9,507 ms is acknowledged immediately and an unblocked boost starts at 9,520 ms. A press exactly on an open boundary can start a boost there. At the same instant resolve finishes before passes, close expired or interrupted effects, accept a valid cheer, then start due landmarks, eligible chase or a waiting cheer in that order. Use stable racer IDs within a class, except for official finish ties. Publish places after the simultaneous group resolves. Use the sequence number to disambiguate equal timestamps.
4. For a finisher, calculate the fraction of the step needed to cross from remaining distance divided by potential distance gained. Compare crossing instants before rounding. In a 20 ms step starting at 29,980 ms with 0.20 units of travel, remaining distances of 0.05 and 0.15 yield 29,985 and 29,995 ms. The earlier crossing wins even if both display as 30 seconds.
5. If crossing instants are exactly equal, use one reproducible seed-based ordering of the tied IDs, independent of the player's role. Flag everyone in that tie in the event, record and results. Never use display rounding to declare a tie. Freeze finishers in assigned order ahead of unfinished racers. Within the unfinished group sort by descending distance, preserving prior order on equality and stable IDs for an initial display tie.
6. A terminal update contains all remaining events exactly once. Only after three finishes may Engine expose the complete [FinishRecord](domain-entities.md#shared-contracts). Repeated reads must yield the same ranking and log. Neither animation nor commentary can amend a result.

### Balance review during verification

The individual approval covers this comparison. The requester selected the [sample and review criteria](../../plans/u-01-nfr-requirements-plan.md#question-7) individually. The [individual NFR approval](../../plans/u-01-race-session-nfr-requirements-review-questions.md) preserves these targets. No simulation results are available yet. Use a recorded set of seeds across all 11 legal habit sets per focal racer (one empty, four singles, six pairs). Compare each against the same opponents and rotate equivalent setups through the three racer IDs. Run no-cheer trials first, then matched trials with an early, queued where possible, and late cheer. Include the actual example lineups, all-equal controls and identical-input reruns. Keep normal replay random.

Record sample size, win and place shares, finish-time spread, typical and extreme round lengths, habit activations, missed chases, queued or clipped cheers and tiebreaks. Compare like-for-like seeds. At base pace a full snack costs 14 units and a full chase gains 10. A full cheer adds up to 6 units at that pace. An unpaired chase can gain time without a prior pause. Investigate persistent dominance, a systematic lane advantage, rarely visible habits or a cheer that rarely changes a race. Keep a reproducible case for each concern. Present any adjustment for review before changing the initial values. A fair comparison does not require every habit to win equally often.

### Testable Properties

PBT-01 is advisory under the [partial configuration](../../../aidlc-state.md#extension-configuration). Carry these properties into Code Generation planning alongside fixed examples and browser checks.

| Component | Category | Property for later verification |
| --- | --- | --- |
| Pet to Session | Invariant | Current card and artwork stay paired. Only supported, distinct zero-to-two habit sets enter the race. Habit edits and replay preserve matching artwork. |
| Engine movement | Invariant | Distances never decrease or exceed 300. Zero habits still finish. No overlapping actions, repeated habit starts or ineligible chase. |
| Engine input | Invariant and idempotence | At most one cheer acceptance and one resulting boost. Adding repeated attempts after acceptance cannot change movement, ordered facts or ranking. |
| Engine timing | Invariant | Identical setup, seed and timed inputs reproduce event sequence, times and places across frame schedules and mock delays. Compare facts excluding newly allocated identity labels. |
| Engine result | Oracle and easy verification | Independently calculate close crossing times. Verify all three unique IDs occur once, in finish-event order, with causal events in nondecreasing time and consecutive sequence numbers. |
| Session | Invariant and idempotence | Replay keeps the pair and resets the race. Restart removes both identities. Stale callbacks and repeated terminal updates cannot change the current view or trigger a second recap. |
| UI and Commentary handoff | Invariant | Both consumers receive the same ordered facts once. Muting, camera motion and delayed text cannot change them. A pure projection keeps every racer in view. |
| Shared data | Round-trip | Any introduced lossless event or record conversion preserves IDs, times, ordered arrays and optional fields. Rounded display times and raster output are lossy. |

No PBT properties identified for subjective scenery appeal or audible voice quality. Verify those by observation. Commutativity and induction are not assumed for ordered race actions. Use generated domain inputs and boundary values, preserve shrinking and failing seeds, and document any CI evidence gap. PBT-02, PBT-03 and PBT-07 through PBT-09 remain for their applicable stages.

---

## Pet creation rules

**Reconstructed on December 10, 2026** from original code and the [approved rules](../../../inception/requirements/requirements.md).

1. Require at least one nonempty drawing, typed description, or edited transcript before interpretation. Selecting a prepared example copies its source, card, and artwork without an interpretation request.
2. Filter interpretation to supported habits with no duplicates and cap the list at two. Require each retained clarification to use one of its listed answers. A card with no special habits is valid.
3. For a legless drawing, the model can request movement clarification. The app replaces that question with walk, hop, roll, and float. This field describes visual movement. The drawing is preserved as submitted.
4. Confirm the card and artwork as one pair. Prefer the player's image, then artwork keyed to matching appearance, then one new static image. A change confined to habits keeps the artwork.
5. Keep superseded replies from replacing another draft. The original code checks the draft revision when a new draft is chosen or the service resets. The proposed amendment addresses edits and navigation during the same confirmation.
6. A decorative-wings answer should retain the visual wings within existing behaviors. The original card records answers as labels. It leaves the effect of “Remove the wings” undecided, as the area notes record.

### Approved amendment design

- Temporarily disable card editing while confirmation generates artwork. The player can still leave Check. A result from a confirmation that the player left cannot publish Ready, change the draft, or replace a later result. A failed request returns control to the current card so the player can try again.
- Show the bundled source in Describe. Unedited source keeps the example's bundled card and artwork available without an interpretation request. A changed source follows the fresh-input flow and needs a new interpretation before it can be confirmed.
- Reuse submitted or matching artwork under the same rule as the original design. When confirmation will generate artwork, show the player that the confirmed appearance can be sent to OpenAI before the Confirm action.

[December 10 decisions](../../plans/u-01-pet-creation-amendment-design-questions.md)

## Commentary and Audio

Proposed for review against FR-06 through FR-09 and [Q14–15](../../plans/u-01-functional-design-plan.md#commentary-and-audio).

1. Prepare the introduction and all applicable routine lines together. Show the opening before Go. A cue only fires on its own event, once. A queued cheer acknowledges the input. Only boost-start means acceleration.
2. A live candidate is a logged pass into first at or after 2,000 ms involving the player as passer or passed racer. Check both IDs against the event and verify the leader against the latest standings. Skip duplicate sequences, finished races and hidden-tab catch-up. One live request at once, two attempts per race, including failed attempts. Never wait for narration to advance play.
3. At receipt, display and speech start, require the same active race, uninterrupted leadership and age at most 3,000 ms since the event. Losing and retaking first never revives an old call. Drop stale captions and pending speech. End an invalidated lead claim immediately. Skip missed optional highlights without an alert.
4. A required opening failure prevents Go. A required recap failure leaves all places visible. Identify the failed step and offer Restart. Discard retired failures. No voice means visible captions with a status indicator.
5. Engine places are final. Ground the recap in recorded events. Distinguish unused, accepted without a boost, clipped and complete boosts. Do not credit a win to a cheer without evidence or invent a counterfactual result.
