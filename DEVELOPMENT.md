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
| `src/browser/main.ts` | Session (temporary) | Mounts pet creation alone until Session exists. |
| `src/server/app.ts` | Shared | Express app; each area mounts its router here. |
| `src/server/pets/` | Pet creation | Pet routes and the OpenAI adapter. |
| `src/browser/engine/`, `session/`, `commentary/`, `speech/` | Race / Commentary | Not created yet. |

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

The habit catalog in `src/shared/pet.ts` (`snack-stop`, `chase-burst`, `post-scratch`, `nap-slowdown`) is a proposal. The race area owns trigger rules, magnitudes and durations; add or rename habits there together.

## Branches and records

Feature work goes to `main` through team review. A follow-up amendment can first target its feature branch, as in the review of pet-creation PR #2. Use the [shared AI-DLC records](aidlc-docs/construction/README.md) on either branch and record approvals at each applicable stage.
