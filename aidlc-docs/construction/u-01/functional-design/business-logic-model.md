# U-01 business logic model

## Race and Session

**December 15, 2026 · [Individual Functional Design approval](../../plans/u-01-race-session-functional-design-review-questions.md).** Based on the [individual selections](../../plans/u-01-functional-design-plan.md#race-and-session). Group 22 approval and Commentary coordination remain open. Gameplay values are provisional. The earlier [pet creation record](#pet-creation-behavior) follows this design.

Sam chooses Biscuit and confirms the bundled artwork. Biscuit stops for a snack, Pepper passes, and Sam presses Cheer. The button responds at once. Biscuit finishes eating, chases the nearest eligible rival, then gets Sam's boost. The engine records each cause separately. A player who never presses Cheer also gets a complete race.

This scenario illustrates [US-06 and US-07](../../../inception/user-stories/stories.md#racing-and-commentary). The actual order depends on movement. The [engine rules](business-rules.md#race-and-session), [data and mock events](domain-entities.md#race-and-session) and [screens](frontend-components.md#race-and-session) describe the same round.

### From confirmation to results

| State and trigger | Session action | What the player gets |
| --- | --- | --- |
| Creation or Check · confirm | Accept only the current session, draft revision, current edits and matching sprite. Pet validates zero to two habits. Keep the original drawing or approved generated or example artwork. | Ready with the confirmed pair. A zero-habit pet can start. A stale reply cannot open Ready. |
| Ready · edit | Preserve matching artwork for reuse. Invalidate start eligibility when the source or card changes. Require a current confirmation before racing. | Existing creation navigation and corrections, including habit-only edits without another image request. |
| Ready · Start Race | Lock one confirmed pair. Resolve the two bundled rivals, allocate a fresh race ID and seed, check that the three pictures can be shown and ask Commentary to prepare one opening and routine set. Ignore repeated Start actions. | A visible preparation state. No movement or cheer yet. Sound can be enabled by the player gesture. |
| Preparing · active preparation succeeds | Present the opening with the racers and run one three-second countdown. Scope the countdown to this race. | The opening precedes Go. Speech need not finish before Go. |
| Countdown · Go | Start Engine once with the frozen setup. Set elapsed game time to zero, empty the log and make one cheer available. | Three racers start together on one course. |
| Racing · elapsed time or cheer | Pass game time and buffered inputs to Engine. Deliver each ordered update to UI and Commentary without waiting for speech or a network response. | Movement continues during pending highlights. The player can use one cheer until their own finish. |
| Racing · first or second finisher | Freeze the individual place. Continue advancing unfinished racers. | Finish markers appear as earned. No final table yet. |
| Racing · third finisher | Consume the terminal update once. Read Engine's completed record, retire race chatter and publish Results in the same transition. Call Commentary's finish once with that record. | All three official places immediately, with replay and restart available even while the recap is pending. |
| Results · recap arrives | Accept a response only for the current results and operation. Update the recap area through the Session subscription. | The published places stay fixed on success, delay or failure. |

### Reusing or leaving the round

| Action | Keep | Retire and transition |
| --- | --- | --- |
| **Race again** from Results · US-13 | Session, confirmed card and sprite, same opponents, course and sound preference. | Retire the race. Start fresh preparation immediately with a new race ID and seed. No new interpretation or artwork. The next Go has a clean log and fresh cheer. |
| **Back** during preparation, countdown, racing or results · Q11 | Same confirmed pair, edit context and sound preference. | Retire the race and return to Ready. Forward or an old history entry cannot revive a result, create a new race or replay a request. Require a fresh Start. |
| **Restart** after failure or from Results · US-14 | Bundled assets remain available. | Invalidate both session and race first. Release all player state and return to fresh creation or example selection with a new session identity. |
| **Make another pet** or end session | Bundled assets. | Apply the same cleanup. An exit does not initiate new work. |

**Race retirement.** Invalidate the old race before handling callbacks. Stop its timer and animation. Discard queued inputs, engine state, log, result, seed, temporary images and race subscriptions. Call `clearRace` to retire captions, pending lines, playback and outstanding commentary. Keep the reusable confirmed pair only when returning to Ready or replaying. Reset the view's event cursor for the new identity. Repeated cleanup must be harmless.

**Session retirement.** Also release capture and pending microphone permission, detach old view listeners, reset Pet, invalidate all draft operations, clear the pad, form values, transcripts, image references, cached confirmations and errors. A late microphone grant must release its tracks. Remove stale history access to previous data. Keep no player data in browser storage or diagnostics.

### Failures and delayed work

- **Creation.** Distinguish field validation from a required request failure. Keep the [creation retry behavior](../../../inception/requirements/pr3-follow-up-requirements.md#approved-changes) and offer Restart beside a failed transcription, interpretation or image request. A retry uses a fresh attempt identity. A revised submission can supersede a pending attempt without waiting for it. Ignore its predecessor even on the same revision. Clear the obsolete alert when the player corrects, replaces or successfully retries the affected input.
- **Opening.** A failed required preparation names the operation, stops the countdown from starting and offers Restart. A locally unreadable sprite likewise blocks Go with artwork-specific guidance. Never silently substitute a different pet or make a live request to rescue a mock round.
- **During play.** A missing device voice leaves captions and status visible. A missed optional highlight can be dropped while motion continues, subject to Commentary confirmation. An old response can neither fail the active operation nor introduce a stale caption.
- **Results.** A failed required recap names the operation and offers Restart alongside the ranking. Keep Race again available. A late recap for a previous race cannot update or interrupt the next one.

### Handoff and verification boundary

UI uses Session as its entry point. Session coordinates Pet, Engine and Commentary through the [approved calls](../../../inception/application-design/unit-of-work-dependency.md#internal-handoffs). The [merged entry point](../../../../src/browser/main.ts) has an empty confirmation callback. Integration must replace that gap and account for the creation view's direct Pet calls, hash navigation and retained artwork. There must be one authority for the current round.

For independent development, a controlled substitute for Commentary can return a prepared opening, delay a highlight through two changes of leader, hold a recap across replay and fail a required operation. The same engine log and results must emerge under identical inputs with fast, late or absent in-race commentary. Verify both a fresh drawing and a prepared example through Results. These checks are planned for the module. Full U-01 Build and Test follows completion of the unit.

---

## Pet creation behavior

**Reconstructed on December 10, 2026** from PR #2 at `2c20626`. This covers the creation portion of U-01. [Approved story criteria](../../../inception/user-stories/stories.md) · [Area notes](../../pet-creation/functional-design.md)

| Story | Behavior at the reviewed commit | Open issue in the approved amendment scope |
| --- | --- | --- |
| US-01 | Start a draft from a sketch, typed words, editable transcript, or any combination. Erase one stroke or clear the pad. Prepared examples open the same card review with bundled artwork. | The bundled source description is held by the service, but opening Describe from the example leaves the text editor empty. |
| US-02 | Request microphone permission after Record. Stop manually or after the time limit, send audio for transcription, and expose the words for editing. The ordinary stop path releases capture. | Permission can finish after leaving the screen and start capture there. |
| US-03 | Review and edit name, appearance, supported habits, and conflict answers. A ready card requires zero to two supported habits and an answer to every retained question. | An in-progress image request can confirm an earlier card after the player edits a habit. |
| US-04 | Choose the submitted drawing as the artwork, including when text or speech was also supplied. Confirmation preserves the cropped transparent image from the drawing pad. | Review stops at the confirmed artwork handoff. |
| US-05 | Generate one static image from the confirmed appearance when an original drawing or matching artwork is unavailable. Match prior artwork by appearance to reuse it after habit-only changes. | The confirmation screen omits disclosure that edited appearance will be sent for image generation. |

The `PetService` pairs `ConfirmedCard` with a sprite before the Ready screen receives it. The [amended behavior and verification](../code/pet-creation-summary.md#amendment-behavior) address the recorded review gaps. The semantics of “Remove the wings” and actual upload-format verification remain open design items beyond the six fixes selected in option A.

## Commentary and Audio

Proposed sequence for one round. Prepare the batch while Session loads art. Show the intro during countdown. On each update, consume new facts in sequence, then validate against the current standings. Match routine captions immediately. Start eligible highlights asynchronously. Keep captions independent of whether a voice is busy.

Example: Biscuit loses first to Pepper at 9,100 ms. If Pepper holds first, a line arriving at 11,000 ms may display. If speech is busy until 12,101 ms, skip the audio. If Biscuit retakes first at 10,000 ms, discard the original claim even if Pepper later leads again. A CPU-only pass never spends a request.

At the terminal update cancel live work and clear speech and race captions synchronously. Session displays all three places without awaiting the recap. Use the complete log for a short historical explanation. Restart or replay invalidates outstanding callbacks, even when the transport ignores cancellation. Replay keeps sound preference and resets both request slots.
