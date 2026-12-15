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

## Technical review of 91eed11

Codex sent the following English prompt to a separate AI reviewer after implementation. The reviewer had no access to the private conversation. This review covers the implementation at 91eed11. The team approval recorded above applies to the earlier version.

### Review prompt

Review the Commentary and Audio implementation at 91eed11 in work/Draw-and-Dash. Read only the project code, tests and US-08, US-09, US-10 and US-12 in the story map. Which passes should use the two live requests? Can a delayed call survive a lead reversal or replay? Can the recap mistakenly credit a queued cheer? Check the implementation against the stories. Report the most consequential reproducible issue, if any, with the relevant function and a recommended test. Answer in English in at most 180 words. Do not edit files, contact external services or run paid calls.

### Reviewer response

**Finding — US-08/US-10:** `Controller.observe()` processes routine events sequentially, and `display()` replaces the entire caption list. With seed 1, advance to 9,240 ms with a cheer at 9,230 ms. The snack starts at 9,220 ms, but the queued-cheer caption immediately overwrites it. `Speaker.play()` can still be speaking the snack line, leaving audio and captions inconsistent.

**Recommended test:** Add this case to `commentary-controller.test.ts` using the real controller and an idle fake speaker. Assert that the snack caption remains visible alongside its spoken call. Prioritize simultaneous routine captions accordingly.

**Live requests — US-09:** Spend the two attempts on fresh, player-involved passes into first place from 2,000 ms onward, with the passer still leading. Only the latest lead change per update qualifies.

**Delayed calls:** Reversal and replay invalidate pending requests and speech, even if the original leader returns.

**Recap — US-12:** A queued cheer alone receives no boost credit. `cheerEvidence()` requires a linked `boost-start`.

Static review only. No files changed or paid calls made.

### Reproduction and correction

Two regression tests reproduced the missing snack caption. With seed 1, the snack started at 9,220 ms and the queued cheer arrived at 9,230 ms. A single update at 9,240 ms and a split update both lost the first caption.

The controller now keeps both event references and displays both facts when a queued cheer overlaps its blocking habit. Only the new line is offered to the speaker. A separate check covers reversed delivery at exactly 9,220 ms and removal at the next routine. A synthetic recap fixture checks both phrases for an accepted cheer without a linked boost.

### Verification after the correction

- Node 24.24.0, FC_SEED=594022. Type checking, 112 tests across 18 suites and production build passed.
- Additional local simulation used Biscuit with snack and chase habits, seeds 1 through 500, 100 ms updates, muted audio and immediate mock responses. For each seed, run once without cheering and once each with a cheer at 9,500 and 29,500 ms. All 1,500 recaps matched the winning name and recorded cheer outcome. The runs produced 500 unused cheers, 500 full boosts and 500 clipped boosts. The accepted-without-boost condition was tested separately with a synthetic record.
- Across these runs, 21 races used zero live requests, 719 used one and 760 used two. No race exceeded four total commentary requests. This simulation does not measure network latency or voice quality.
- The Playwright launch issue and live checks listed above remain open. No paid requests were made.

## Voice recovery and browser verification

A failed utterance previously prevented every subsequent call. A regression test reproduced the failure. The speaker now drops the failed line and any waiting highlight. Each new eligible line can try again without another model request. Muting cancels the pending timer. The browser adapter treats an end event within 100 ms without a start event as a probable silent failure. If no start arrives within five seconds it cancels the pending utterance. These thresholds are heuristics and cannot measure speaker output.

Local checks passed with Node 24 and FC_SEED=594022. All 114 tests in 18 suites, type checking and production build passed. Tests cover failed playback followed by a new call, immediate end, missing start, intentional cancellation and successful playback.

In a foreground Chrome check, four local voices returned end events in 4–7 ms without a start event. Two successive calls reached the updated adapter despite the first failure. The production build with mock model responses showed Voice unavailable, preserved captions and allowed Cheer, ranking and recap. Audible narration remains intermittent and needs a check on the demo laptop.

Playwright interactions in the existing Chrome session exercised replay and caption bounds at 1280×720 and 1366×768. The full suite still requires a separate run. The pull request workflow now includes a Chrome job with mock responses, one worker and no retries. Local discovery found 16 pet creation, 12 race and session, and 2 commentary journeys. The workflow parsed locally. No hosted result exists yet.
