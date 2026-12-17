# U-01 · Commentary and Audio

**Delivery · December 17, 2026** — [Question 3, answer B](../../plans/pr5-follow-up-code-review-questions.md#question-3) accepted the corrected follow-up. Commit `8632019` followed `6837f10`. The team reported both [PR #5 checks](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/5/checks) passed and helped inform the decision to merge `feature/commentary-audio` into `main`. Merge `b0766bc` retains the branch tip's tree. Earlier approval and CI notes below describe the revisions under review at the time. See [whole-unit verification](../../build-and-test/build-and-test-summary.md) for current results.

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

## PR 5 follow-up

The [approved patch plan](../../plans/u-01-code-generation-plan.md#pr-5-commentary-follow-up) addresses the [four review findings](../../../audit.md#pr-5-review-findings) on top of 6837f10. The race engine, gameplay values, server route, model response schema and call budget are unchanged.

| Story | Reproduction | Behavior after the change |
| --- | --- | --- |
| US-08, US-09, US-10 | Biscuit, seed 393. A pass interrupts the snack caption before Cheer at 9,190 ms. | The active effect supplies the snack reference even after a highlight. The caption keeps both facts. A previously delivered snack is not offered to speech twice. |
| US-08, US-10 | Seed 1, Cheer at 4,990 ms. Acceptance and boost arrive together. | One combined call carries both event references. An idle speaker receives the same text as the caption. |
| US-10 | Delay the seed 1 snack utterance from 9,240 ms until chase at 10,640 ms. | An obsolete unstarted job releases the speaker. Late callbacks cannot interrupt a newer line. A valid waiting highlight remains eligible. A routine already audible may finish. |
| US-08 | Hold artwork after text arrives, fail decoding, time out or return to Ready. Hide and restore during countdown. | Session releases the prepared opening once both operations succeed. It remains readable during countdown without restarting the voice. Go clears the opening and cancels an unstarted request. |
| US-12 | Seed 269, Biscuit, no Cheer or player pass. | The recap can select the logged snack or chase. The browser supplies the selected event reference and official place. Player passes still take priority. |

The seed 269 mock recap reads “Hoot takes first! Biscuit paused for a snack and finished third. No cheer used.” The wording makes no claim about where Biscuit would have finished without the snack. If there is no player pass or recorded player habit, retain the winner and verified Cheer result. The API rejects recaps with mixed pass and habit evidence, duplicate cues, routine phrases or more than two candidate moments. Names stay in the browser.

### Patch verification

- Node 24.22.3, FC_SEED=594022, Vitest threads. All 132 tests in 18 suites passed, up from 114. Type checking, the production build and diff checks passed. [Reproduction commands](../../../../DEVELOPMENT.md#pr-5-commentary-regressions).
- The original caption, late speech, early opening and missing habit cases failed before their respective fixes. The focused controller, speech, session and contract suites passed 43 checks. The evidence and HTTP suites passed 11 checks.
- An additional in-memory run used Biscuit seeds 1–500, 100 ms updates, muted speech and immediate mock choices. Each seed ran once without Cheer and once each with Cheer at 9,500 and 29,500 ms. All 1,500 winners and Cheer outcomes matched the engine. Of those, 1,499 used a player pass and one used a habit. Zero, one and two highlight calls occurred in 21, 719 and 760 races respectively. No race exceeded four calls. Generated no-pass rounds separately exercised more habit combinations.
- Partial PBT covers JSON round trips (02), evidence, ranking and call invariants (03), bounded race generators (07), shrinking and seed replay (08), and fast-check with Vitest (09). Other PBT rules are advisory under the team's configuration. Security and Resiliency extensions remain disabled.
- The first Playwright attempt discovered 32 journeys but could not start Chrome (`spawn EPERM`). The local retry below resolved that verification gap. Hosted results on 6837f10 cover only that revision.

### PR 5 verification retry

On December 17, 2026 (UTC+8), the team’s [request for additional verification](../../plans/pr5-follow-up-code-review-questions.md) was addressed using the existing VS Code npm tasks on the local patch. The managed shell could not start. No changes to the application, tests or machine settings were needed.

| Task | Local result |
| --- | --- |
| `npm run test:e2e` | 32/32 passed in Chrome with three workers in 27.1 seconds. Playwright started its own mock server. |
| `npm test` | 132/132 passed in 18 files in 3.59 seconds with the default task settings. The fixed seed above belongs to the earlier run. |
| `npm run build` | TypeScript checking and the Vite production build passed. |

The tests at 1280×720 and 1366×768 covered restoring the opening after a visibility change, keeping the snack and queued Cheer together after a lead highlight (seed 393), and replaying to a third-place Biscuit finish with a habit recap and no Cheer (seed 269). Both sizes passed the caption visibility checks. Controlled clocks and simulated speech cannot establish real playback or presentation timing.

Follow the [demo checks](../../../../DEVELOPMENT.md#pr-5-demo-checks) for audible output, visible timing, live access, latency, cost and later hosted verification. No paid requests were made. Acceptance for a local commit remains pending.

### PR 5 recap playback correction

During [review A on Question 2](../../plans/pr5-follow-up-code-review-questions.md#question-2), the team heard only the first two sentences of “Biscuit takes first! Biscuit overtook Pepper. Your cheer gave a speed boost.” The controller supplied the full text in one utterance. Seed 4 with Cheer at 9,500 ms reproduces that exact caption. The original cause of the device cutting off speech was not independently established.

The composer retains the sentences it already builds. The controller displays their joined text once. The speaker sends one sentence at a time, advancing only after successful completion and retaining one active job throughout. This preserves punctuation in names. Mute, hiding the tab, replay and playback errors discard the remaining sentences. A late callback cannot advance or repeat the recap. The change adds no model calls. FR-07–09 and US-10 and US-12 already cover this behavior.

On December 17, 2026 (UTC+8), the user reported the issue resolved. The separate local listening attempt was interrupted, so there is no independent audio recording result. The updated [demo step 3](../../../../DEVELOPMENT.md#pr-5-demo-checks) covers full playback and intentional interruption.

- Node 24.22.3 with FC_SEED=594022 and Vitest threads passed 138/138 tests across 18 files, including five browser speech adapter scenarios with controlled callbacks and one stale completion regression. Type checking and the production build passed. The generated recap tests also verify that joining the sentences reproduces the displayed caption.
- The earlier 32/32 mock Chrome run predates this correction. Playwright discovered 32 tests, but the latest launch failed with `spawn EPERM` before execution. Verify both the quality and mock Chrome jobs on the published commit before merging. Live provider access, cost, latency and presentation-device measurements remain separate demo checks.
- Partial PBT compliance remains unchanged. PBT-02 covers existing wire round trips, PBT-03 covers evidence and caption invariants, PBT-07 uses bounded race fixtures, PBT-08 supports shrinking and seed replay, and PBT-09 uses fast-check with Vitest. PBT-01, 04, 05, 06 and 10 are advisory. No new data format or gameplay rule was introduced.
