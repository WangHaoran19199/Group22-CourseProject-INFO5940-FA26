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
