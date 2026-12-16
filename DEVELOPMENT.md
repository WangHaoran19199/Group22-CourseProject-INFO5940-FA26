# Development guide

Setup follows [technical-environment.md](technical-environment.md). Layout follows the [unit of work](aidlc-docs/inception/application-design/unit-of-work.md).

## First-time setup

1. Install Node.js 24 LTS (24.22.3 approved) and npm.
2. In the repository root, run `npm ci`.
3. For the local API or demo server, copy `.env.example` to `.env`. Never commit `.env`. The browser-only mock can run without this step.
   - Keep `PET_PROVIDER=mock` for routine work. No OpenAI calls are made.
   - For a live check, set `OPENAI_API_KEY` and remove `PET_PROVIDER=mock`. Tell Kelan before spending on the team key.

## Running

| What | Command |
|---|---|
| Browser only, mock AI (no server needed) | `npm run dev:mock`, then open http://127.0.0.1:5173 |
| Browser + local API | Terminal 1: `npm run dev:server` · Terminal 2: `npm run dev` |
| Demo build (one origin) | Run `npm run build`, then `npm start` and open http://127.0.0.1:8787 |
| Unit and property tests | `npm test` |
| Browser journeys (mock AI, local Chrome) | `npm run test:e2e` starts its own server on port 5174 |
| Type check | `npm run typecheck` |

## Code layout

| Path | Owner area | Contents |
|---|---|---|
| `src/shared/` | Shared | Contracts used by browser and server. Changing a type here affects every area: announce it in the group chat first. |
| `src/shared/pet.ts`, `pet-validation.ts`, `pet-mock.ts`, `api-pets.ts` | Pet creation | `ConfirmedPet` handoff, habit catalog, limits, validation, fixtures. |
| `src/browser/pet/` | Pet creation | `PetService`, drawing pad, voice recorder, prepared examples. |
| `src/browser/ui/pet-creation-view.ts` | Pet creation | Step screens: start, draw, describe, send, check, ready. |
| `src/browser/main.ts` | Session | Mounts a fresh session, editor, race view and commentary controller with offline or HTTP transport. |
| `src/server/app.ts` | Shared | Express app; each area mounts its router here. |
| `src/server/pets/` | Pet creation | Pet routes and the OpenAI adapter. |
| `src/browser/engine/` | Race | Deterministic movement, timed inputs, deltas and official results. |
| `src/browser/session/` | Session | Browser-local ports, roster, projections, lifecycle and the original test double. |
| `src/browser/ui/` | UI | Application navigation, race controls, Canvas rendering, layouts and results. |

## Handoff for other areas

Session receives a `ConfirmedPet` (`src/shared/pet.ts`): a validated card (name, appearance, zero to two `HabitId`s, conflict resolutions, and a visual-only `motion` of `walk`, `hop`, `roll` or `float`) plus a `Sprite` (`imageDataUrl` drawable on Canvas, `origin` of `drawing`, `generated` or `example`).

To develop without the pet screens, use a prepared example:

```ts
import { PREPARED_EXAMPLES } from './pet/examples';
import { PetService } from './pet/pet-service';
import { MockPetApi } from './client/pet-api';

const pets = new PetService(new MockPetApi(), sessionId);
const result = await pets.confirm(pets.loadExample(PREPARED_EXAMPLES[0]!)); // Biscuit the dog
if (result.ok) startRace(result.value);
```

The engine uses the four catalog habits with [provisional parameters](aidlc-docs/construction/u-01/functional-design/business-rules.md#initial-playtest-values). The snippet above illustrates a fixture. In the app, UI dispatches through SessionPort. Only Session calls Pet, Engine and Commentary. See the [event example](aidlc-docs/construction/u-01/functional-design/domain-entities.md#mock-exchange) and [open agreements](aidlc-docs/construction/u-01/functional-design/domain-entities.md#items-for-commentary-confirmation). Keep simulation seeds, session identity, artwork and source inputs out of Commentary. The new adapter derives a compact set of eligible cues from the public race feed.

## Verify the local race

- Use `npm run dev:mock` for the browser-only path. For the production build run `npm run build`, then `PET_PROVIDER=mock npm start` in a POSIX shell. In PowerShell set `$env:PET_PROVIDER = 'mock'` first and run `npm start`. Check the startup log says mock. Browser-only mode simulates audio. The built demo with a mock server uses synthetic choices and browser speech.
- Run `npm run typecheck`, `npm test` and `npm run test:e2e`. The test-only PR workflow runs every Vitest file with `FC_SEED=594022`. For a property failure, set `FC_SEED` and `FC_PATH` from the shrunk example and run `npm test -- <test-file> -t <property-name>` with the actual file and name. Restore the original environment after reproduction. Keep the separate engine seed and input schedule.
- Run `npm exec --offline -- tsx tests/balance/race-balance.ts --seeds 100` for 1,100 groups. Use 500 for the expanded check. Compare the [observations](aidlc-docs/construction/u-01/code/race-session-summary.md#offline-balance). Investigate timing and habit differences before changing any parameters.
- Follow the [Chrome protocol](aidlc-docs/construction/u-01/nfr-requirements/nfr-requirements.md#demo-laptop-targets) for fresh and prepared pets. Replay before recap, then restart. Check hidden-tab recovery, stale audio and foreground timing separately.

## Branches and records

Feature work goes to `main` through team review. A follow-up amendment can first target its feature branch, as in the review of pet-creation PR #2. Use the [shared AI-DLC records](aidlc-docs/construction/README.md) on either branch and record approvals at each applicable stage.

## Commentary and Audio

Use npm run dev:mock for offline journeys. For a device check, keep PET_PROVIDER=mock and run npm run build followed by npm start. Open the loopback demo in Chrome. Confirm the browser voice at countdown, mute during a routine and check the next eligible line after unmuting. Verify captions with voice unavailable. Check replay during a slow recap. Keep the team key private and confirm access and budget with Kelan before enabling live mode. COMMENTARY_MODEL overrides the server model.

POST /api/commentary accepts up to 2 KiB of JSON. The contract in src/shared/commentary.ts validates op, cues, order, player and rival. The response has picks, moment and mode. Only numbered lanes and supported race facts cross the boundary. A missing key selects server mocks. A live provider failure never silently substitutes a mock result. One opening, at most two live attempts and one recap are allowed by the browser per race. This is a local demo limit, not a server quota. Keep the server on loopback.

Use npm test and npm run test:e2e. For reproducible property tests set FC_SEED=594022. See the [verification record](aidlc-docs/construction/u-01/code/commentary-summary.md).

### Pull request browser checks

The browser job runs separately from the unit and property suite. It uses the Ubuntu runner's Google Chrome and the mock Vite server on port 5174. To reproduce locally, install Google Chrome, run `npm ci` and use `npm run test:e2e -- --workers=1 --retries=0 --reporter=list`. Check the browser job log for failures. A passing mock run does not verify audible playback or model access.

For the demo, verify speech at countdown and again after unmuting. If the browser cannot start an utterance, the game retains captions and tries the next eligible call. Verify sound on the actual presentation device.

### PR 5 commentary regressions

Use Node 24 with the locked dependencies. These checks use mocks. In PowerShell, run the following from the repository root.

```powershell
$env:FC_SEED = '594022'
npm test -- --pool=threads tests/unit/commentary-controller.test.ts tests/unit/commentary-speech.test.ts tests/unit/commentary-evidence.test.ts tests/unit/commentary-api.test.ts tests/unit/commentary-contract.test.ts tests/unit/session.test.ts
npm test -- --pool=threads
npm run build
npm run test:e2e -- tests/e2e/commentary.spec.ts --workers=1 --retries=0 --reporter=list
```

The browser tests control the clock and seeds only on the test page. At 1280×720 and 1366×768, check that returning to countdown preserves the opening. In seed 393, let Hoot’s pass interrupt the snack line, then cheer during the stop. Both the snack and queued Cheer should fit in the caption. Replay with seed 269 and leave Cheer unused. Check Biscuit’s third place against the recap. The [patch report](aidlc-docs/construction/u-01/code/commentary-summary.md#pr-5-follow-up) distinguishes local results from checks that still need Chrome or a real voice.

### PR 5 demo checks

The automated mock suite checks captions and race state. Use the actual presentation laptop, display, audio output and Chrome profile to verify playback and visible timing. Record the date, browser version, viewport, provider mode and observed result of each check. Keep personal paths, keys and raw request data out of the record.

**Browser speech with mock responses.** From the repository root in a fresh PowerShell window, run the following with the locked dependencies installed. This sets the provider only for that shell. The production build uses browser speech. The development mock simulates it.

```powershell
$env:PET_PROVIDER = 'mock'
npm run build
# Continue only if the build succeeds.
npm start
```

1. Open [the local game](http://127.0.0.1:8787/) in Chrome. Select Biscuit, confirm, turn sound on and start. Listen for one introduction when countdown begins. During a second countdown, switch away and back before Go. The caption should return without repeating the introduction.
2. Cheer during the snack stop. Check that both the snack and queued Cheer are visible. Mute mid-call. Speech should stop while captions and movement continue. Unmute and check the next eligible call. A delayed snack line should never begin during the chase.
3. At the finish, check that the order appears without waiting for the recap. Compare the recap with the winner, player place, recorded action and Cheer outcome. With sound on, stay on Results until the voice finishes. Check that each displayed sentence is spoken once, including the last one (for example, “Your cheer gave a speed boost.”). In another round, mute or replay during the second sentence. No remaining sentence from that recap should play. If the device has no usable voice, verify the sound status and readable captions. Record audible playback as unverified on that device.
4. To check visible timing, record the game window only with a known frame rate. Compare the first frame showing the last finish with the first showing the full ranking. Divide the frame difference by frames per second and report the observed delay. Note any stalls and whether a new round or muted playback changes the result. Stop the local server with Ctrl+C and close the temporary shell.

**Live rehearsal.** Confirm account access and budget with Kelan before making paid requests. Use the team's private live configuration in a separate shell and verify live mode. Run one prepared Biscuit round. Record the opening wait, any highlight delays, time from ranking to recap, and actual usage and cost from the team dashboard. For commentary, expect one preparation request, zero to two highlights and one recap. A mock result or a missing key cannot verify model access. Record any error by operation without copying credentials or payloads.

**Hosted checks.** After team acceptance and publication, match the new commit to the PR's quality and browser jobs. A green check on an earlier commit does not cover the local patch.
