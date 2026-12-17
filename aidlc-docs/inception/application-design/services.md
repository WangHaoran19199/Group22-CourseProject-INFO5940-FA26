# Services and orchestration

**Application Design · approved by Group 22 on November 24, 2026.** The services below are sequences of calls among the [components](components.md). Their [method contracts](component-methods.md) can run against mocks in routine development. Only the local API is a separate server process.

## Create and confirm a pet

**Owner — Pet, with Session coordinating the screen.** UI accepts any one or any combination of drawing, typed text, and spoken input. The eraser removes a selected stroke and Undo removes the latest visible stroke. Clear Canvas removes all strokes while preserving other inputs. A voice clip is disclosed and transcribed through API. UI releases the tracks and lets the player correct the transcript. Only the reviewed words enter the interpretation request.

1. For fresh input, send the selected drawing, text, and edited transcript through `interpret`. For a prepared example, `loadExample` copies both the bundled source and its matching draft directly into the same review screen (2A). Selection costs no interpretation call. Changing the source requires fresh interpretation. A direct card edit stays local.
2. Show appearance, supported habits and unresolved conflicts. A winged drawing paired with “cannot fly” produces a focused question. Choosing decorative wings preserves the drawing and rules out flight behavior. `edit` applies the answer or field changes locally (1A). Only the player’s explicit request for reinterpretation starts a new interpretation call.
3. On confirmation, validate the current revision, answered conflicts and zero to two allowed habits. A supplied drawing is the racing sprite. Without a drawing, reuse a previously approved sprite if its appearance still matches, or generate a simple static hand-drawn sprite from the confirmed appearance. A habit-only edit keeps that artwork.
4. Lock card fields during confirmation but allow navigation. Accept only the active card and matching artwork. Leaving Check retires the request. Failed interpretation keeps the inputs for **Create pet**. Failed image generation keeps the edited card for **Confirm pet**.

**Review example.** Select the prepared snack dog, remove its chase habit, and confirm. The original sketch still races. The model-call record for this example has neither an interpretation call on selection nor an image call on confirmation. The race still uses generated introductions, commentary, and recap.

## Prepare and run a race

**Owner — Session.** Start Race from Ready creates a fresh race ID and seed. Load artwork for the three racers and prepare commentary in parallel. Only when both succeed does Session call `showOpening` once and begin the three-second countdown. A failed preparation prevents Go. For preparation and recap, show a longer-wait notice at five seconds and fail a pending operation at 15 seconds.

Engine advances in 20 ms steps from Go. Session supplies timed inputs and publishes ordered updates to UI and Commentary without waiting for speech or HTTP. A valid Cheer consumes the allowance immediately. An active or due habit takes priority. Record the boost only if it actually starts before the player finishes.

**Review example.** A dog begins a snack pause. UI uses the static sprite, snack prop and movement cue to show the dip. A rival passes while the dog is eating. If chase is still eligible when the pause ends, Engine emits the next movement event. UI can show the burst even with sound muted and captions covered. Fixed initial state, timed input and seed must reproduce the event order and finish order.

## Select, display and speak commentary

**Owner — Commentary.** Prepare one batch of phrases. Match routines to new events once. A logged pass into first involving the player at or after two seconds can trigger a highlight. Allow one in flight and two attempts per race, including failures. A rival-only pass cannot spend a slot. The [shared endpoint](component-methods.md#api) receives cues and lane indexes. The full record stays in the browser.

| When | Caption | Browser speech |
|---|---|---|
| Matching routine event | Show the prepared line. A Cheer during a habit keeps both the habit and the queued press visible. | Skip busy routine audio. Recheck the triggering effect before delayed speech begins. |
| Live response arrives | Require the same race, uninterrupted leadership and age at most three seconds. A lost and regained lead cannot revive the old call. | Play if free or keep one eligible highlight. Check freshness again when playback begins. |
| Player mutes mid-line | Captions remain available and the current race continues. | Cancel active speech, empty the pending slot, and invalidate the old completion callback. Unmute picks up the next eligible line. |
| Device has no usable voice | Display sound status and continue captions. | Skip playback. |
| Finish, replay, or restart | Retire in-race captions and invalidate old requests before publishing the new view. | Cancel race chatter and discard the pending slot. Only the active results screen can speak its recap. |

The model selects compatible phrases and a recap moment from options supplied by the game. The server and browser validate selections. The browser uses the original event references to insert names and positions. Hiding the page stops speech. Returning catches up the race without replaying missed calls.

**Review example.** The cat passes the dog and a live request starts. If the dog retakes the lead before the response returns, discard a line announcing that the cat now leads. If a valid line was already captioned but its pending audio goes stale, skip playback. The speech check and the response check protect different moments.

## Finish, replay and restart

**Owner — Session, with Commentary for the recap.** Publish all three places at the terminal update, retire race chatter and pass the final record to `finish` once. Prefer a pass involving the player. Otherwise use a recorded player habit and place when available. With neither, report the winner and Cheer outcome only. Show the complete caption and speak each sentence in order. A failed recap leaves the ranking and replay available.

| Transition | Retain | Invalidate or release |
|---|---|---|
| Back from the race or results | Confirmed card, artwork and sound setting | Retire the current race and return to Ready. |
| Replay from results | Current confirmed card and sprite, bundled opponents, sound preference | Retire old race ID, pending messages, timers and playback. Allocate a fresh race ID, seed, log and cheer. A late recap from the previous race cannot enter the new one. |
| Required API failure in current work | A safe operation label for the error screen. If the recap failed, the official ranking is already available. | Offer restart. Stop work that belongs to the failed flow. A late failure belonging to an old race or draft cannot end the current one. |
| Restart after failure or end session | Bundled team assets stay available for future selections. | Invalidate session and race identities, stop capture and speech, release draft, confirmed pet, sprite references, captions and event log. Restart returns to fresh creation or example selection. |

**Review example.** Fail sprite generation for a voice-created pet. The player sees that pet image creation failed and can restart with the prepared dog. Even if an old response then arrives, the dog’s card and subsequent commentary belong to the new session.

## Verification and cost

Use mocked API responses and a fake speech adapter for ordinary Vitest and Playwright checks. Exercise delays, invalid results, duplicates, speech completion, and out-of-order responses explicitly. Use fast-check for bounded habits, cheer consumption, reproducible results and applicable lossless data round-trips. The [team rehearsal](../../construction/plans/build-and-test-review-questions.md#rehearsal-evidence) recorded live access and qualitative performance. Kelan tracks aggregate usage against the $20 budget, including the $5 rehearsal and demo reserve.

[Dependency matrix and flows](component-dependency.md) · [Design overview](application-design.md)
