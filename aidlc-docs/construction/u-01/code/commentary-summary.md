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
