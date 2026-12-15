# U-01 · Commentary and Audio

## Baseline

On feature/commentary-audio from 2b9d536, type checking, 89 tests and build passed before implementation. Automated Chrome launch failed before browser checks. Keep the existing race contracts, gameplay, synthetic test double and timing rules.

## Evidence

Game events determine eligible calls. Only lane indexes, cue categories, operation and order leave the browser. Local names use lane numbers to disambiguate duplicates. The engine supplies ranking and cheer evidence. A pass during a snack requires an open snack interval. The two initial evidence tests passed, including generated race setups.

## API

POST /api/commentary accepts prepare, highlight and recap. The server validates small requests and structured output, cancels on disconnect or timeout and returns only phrase indices, a moment index and provider mode. No persistence. Four HTTP tests passed using synthetic data. Fixed the model parameter type and reused the existing ES2023-compatible deferred helper after type checking.

## Browser and session

The new controller consumes the existing race feed. A separate speaker cancels stale work, skips busy routines and keeps at most one pending highlight. Mute suppresses audio and preserves captions. The browser inserts names and shows official places independently of the recap. The mock and HTTP transports share the controller. No changes to movement, boost strength or final order.

## Verification at code review

- Local Node 24.24.0, FC_SEED=594022. Type check, 18 suites with 108 passing tests (89 baseline plus 19 new) and production build passed. No remote CI result yet.
- Evidence, HTTP, scheduler and speech tests cover malformed input, timeout, disconnect, duplicate events, name collisions, reversal, 1,999/2,000 and 3,000/3,001 ms boundaries, hidden updates, playback cancellation, failure and replay. Seed 2 exercised a 2.8 s delayed lead call while the player cheered. A separate test checks cancellation when a routine replaces a lead caption.
- Served dist through createApp with local mocks. The game page loaded and all three commentary operations returned HTTP 200 with mock mode.
- Manual Chrome check in dev:mock. Biscuit opening, mute, queued cheer while chasing, cheer used, then Biscuit first at 30.040 s ahead of Hoot and Pepper. The recap matched the finish. Replay retained mute, replaced the recap with the new opening and allowed sound again. The sampled recap fit at 1280×720 and 1366×768. This check preceded the final simulated-age cancellation fix, which has a regression test.
- Playwright stopped on Chrome launch before the first scenario, with a process permission error. The remaining 29 did not run. All 30 journeys need a working browser runner. The standalone tsx CLI also encountered a local IPC permission error, so the smoke check used Node with the tsx import and the app factory.

## Open checks

Real browser audio, no-voice device behavior, complete viewport journeys, precise 100 ms feedback, model availability, latency and billed cost remain unverified. No paid calls. Before the demo, rerun browser tests and check the actual laptop. Team code approval, GitHub review and whole-unit Build and Test are separate.

## Code review

Ken relayed team approval for PR preparation at ed9c3b9. The remaining checks above stay open. No GitHub approval or whole-unit sign-off is implied.

## Follow-up Chrome checks

Two additional automated walkthroughs used an already open Chrome session with simulated commentary and audio. In the first race, the player muted speech, saw the snack caption and queued a cheer. The official result and recap both recorded a boost. Replay preserved mute and replaced the recap with the new opening. In the second race, both the result and recap reported an unused cheer. Both recaps named the official winner. These walkthroughs leave the 30 Playwright cases outstanding.

## Example prompts for design review

These examples were written after implementation from the game rules and test cases. They illustrate how to review the design. They are not a transcript of development.

### Which passes deserve live commentary? · US-09

**Example prompt**

> We can request two live calls per race. Compare using them on the first two passes with saving them for changes in the player’s lead. Which rule would you recommend, and what would a player miss?

**Recommendation**

Save both calls for moments when the player takes or loses first place, starting at 2.000 seconds. This leaves some races without a live call, but two opponents swapping places cannot use up the player’s highlights.

**Check** — A qualifying pass at 1,999 ms uses no request. At 2,000 ms it can use one. Delivering the same event twice must use only one request.

### Is a delayed call still accurate? · US-09 and US-10

**Example prompt**

> A player takes first, loses it and regains it before the original call arrives. Is checking the current leader enough? Give a rule for both the caption and the voice.

**Recommendation**

Show or start reading a call only within three seconds of the pass and only if the same racer has held first continuously. Check again when the speaker becomes free. A reversal permanently invalidates the earlier call, even if the same racer leads again.

**Check** — With an uninterrupted lead, accept a call at 3,000 ms and discard it at 3,001 ms. Repeat with a reversal during the wait. The earlier call must stay silent and off screen.

### What can the recap say about a cheer? · US-08 and US-12

**Example prompt**

> A player cheers during a snack stop. The racer is still waiting for the boost when the race ends. What can we say in the caption and recap, and which events support each claim?

**Recommendation**

Acknowledge the queued cheer immediately. Describe a speed boost only after the engine records its start. If the race ends first, report that the cheer was accepted without a boost. Use the official order for the winner and avoid attributing the win to the cheer.

**Check** — Compare rounds with no cheer, a queued cheer, a boost cut short at the finish and a completed boost. Each recap should match its event log.

See the [controller tests](../../../../tests/unit/commentary-controller.test.ts), [speech tests](../../../../tests/unit/commentary-speech.test.ts) and [race evidence rules](../../../../src/browser/engine/types.ts).
