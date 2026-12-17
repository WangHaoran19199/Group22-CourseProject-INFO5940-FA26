# Draw & Dash unit of work

**U-01 means Unit of Work 01, the entire Draw & Dash game.** The browser and its local Express server deliver one playable round, from creating a pet through results and replay. Group 22 approved this single unit on November 24, 2026. It owns all 14 stories for [Sam, the casual player](../user-stories/personas.md#p-01). [Unit plan](../plans/unit-of-work-plan.md) · [Final verification](../../construction/build-and-test/build-and-test-summary.md)

## Responsibility and ownership

Three different team members led the work within U-01. Each lead coordinated the player outcomes listed below, with shared review and follow-up fixes across the team. The [story map](unit-of-work-story-map.md) shows the contributing components. The [Construction guide](../../construction/README.md) links each area to its code summary and explains the earlier pet-creation folder.

| Lead area | Stories | Responsibility at the handoff |
|---|---|---|
| Pet Creation and Review · Wangxinzhu Zou | US-01–US-05 | Deliver a confirmed card and its matching sprite to Session. Fresh drawing, text and voice work independently or together. A bundled example opens with editable source and draft. Direct edits and conflict answers take effect before confirmation. Use the submitted drawing when present. Otherwise reuse matching art or generate a hand-drawn-style sprite from confirmed appearance. |
| Race and Session · Kelan Mao | US-06, US-07, US-11, US-13, US-14 | Run one human pet and two bundled rivals on one fixed course for about 30 seconds. Engine applies zero to two habits sequentially, accepts one timed Cheer that can wait behind a habit, and determines event and finish order. Session publishes the ranking immediately and manages replay and restart. |
| Commentary and Audio · Ken Li | US-08–US-10, US-12 | Use AI to select phrases for the opening, routine events, eligible passes and recap. Match each call to race facts in the browser. Keep captions available while controlling speech, mute and cancellation. |

**Module ownership.** UI owns the controls, microphone capture, strokes and Canvas display. Pet owns the revision under review. Session owns the confirmed pet, phase and active race identity. Engine owns simulation state, log and rankings. Commentary owns caption text and decides whether a highlight is still current. Speech manages playback and one waiting highlight. API owns HTTP validation and server-only provider access. The [dependency matrix](unit-of-work-dependency.md) shows who calls whom.

## Greenfield code organization

One npm project at the repository root contains the following code.

| Location | Contents and boundary |
|---|---|
| `src/browser/` | Vanilla TypeScript and Vite entry point. Group UI, Session, Pet, Engine, Commentary and Speech by module. Place the local API client here and bundle the team-authored demo examples and opponents with the browser. |
| `src/server/` | Loopback Express entry point, request validation, and OpenAI adapters for the six [local API operations across four POST routes](component-methods.md#api). Read credentials from the server environment. |
| `src/shared/` | Browser/server request and result types and shared domain contracts for confirmed pets, race events and finish records. Keep DOM, microphone, credentials and provider clients in their owning modules. |
| `tests/` | Vitest and fast-check checks for pure rules and transformations, mock API and speech fixtures, and Playwright journeys. Use synthetic inputs for tests. Keep user submissions in session memory. |
| Repository root | npm manifest and lockfile, TypeScript, Vite and test settings. Additional project configuration can live in `config/` as needed. AI-DLC records live in `aidlc-docs/`. |

## Verification scope for Construction

- **Creation.** Reach review with each input alone, all inputs together, and a prepared example. Resolve decorative wings, confirm zero to two supported habits, and verify original artwork or generated sprite reuse after a habit-only edit.
- **Race and narration.** Exercise a snack pause followed by an eligible chase, a second cheer attempt, two overtakes during one live request, and finish while commentary is pending. Compare event order and ranking under identical timed inputs and seed where applicable.
- **Lifecycle.** Hear a snack call mid-race, mute while the racers keep moving, and follow the captions. Replay with the confirmed sprite and a fresh cheer. Simulate a required API failure, restart, and ensure an old response cannot enter the new session.
- **Privacy and cost.** Disclose selected inputs before submission, enforce server-side validation and input limits, stop microphone tracks, and keep credentials and raw or generated player content out of logs. Routine checks use mocks. Kelan coordinates account access and usage checks. The $20 budget includes $5 for rehearsal and the demo.

The [final requirements](../requirements/requirements.md#scope-boundaries-and-open-decisions) distinguish settled behavior from provisional tuning. The [team rehearsal](../../construction/plans/build-and-test-review-questions.md#rehearsal-evidence) confirmed live access and overall playability. Detailed timings and actual costs were not supplied.
