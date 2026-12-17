# Draw & Dash application design

**Original design approved by Group 22 on November 24, 2026 · AI-DLC v1.0.1 Inception.** The team approved the [design plan](../plans/application-design-plan.md), including direct edits to the pet card (1A) and bundled examples containing source input and an editable draft (2A). This design connects those decisions to a complete round for [Sam, the casual player](../user-stories/personas.md#p-01).

**December 17 review.** The [Construction guide](../../construction/README.md) identifies the three areas within U-01. The contracts and checks below reflect the merged implementation, including the [PR #3 amendments](../requirements/pr3-follow-up-requirements.md).

## A round from sketch to recap

Sam sketches a dog with wings and says it cannot fly. After Sam edits the transcript, the game interprets the selected inputs and asks about the conflict. Sam marks the wings as decorative, confirms the habits, and sees the original lines on the track. The same review screen also opens immediately when Sam selects the team’s prepared dog. A fresh pet described entirely through speech or text gets a static hand-drawn-style sprite after confirmation.

On one approximately 30-second course, Sam’s dog races two bundled computer pets. The dog can give up the lead for a snack and then chase the rival that passed it. All three pets obey the same movement rules. Sam can decide when to use one cheer or let the race finish without it. The engine emits the snack stop, pass, and subsequent burst in order. Canvas animates those facts. Commentary can describe them without deciding the outcome.

At the finish, Sam sees the engine’s ranking immediately. An AI recap can then explain where the dog lost a position, using the completed race log. Replay retains the card and sprite, grants one new cheer, and starts a fresh log.

## Structure and interfaces

| Owner | Data or decision it controls | Handoff |
|---|---|---|
| Player interface (UI) | Form, sketch strokes, recording lifecycle, dialogs, visible race and results | Sends player intents and game time to Session. Reads screen updates, animates static artwork and renders captions as text. |
| Game session (Session) | Session phase, active race ID and confirmed pet | Dispatches edit and race actions. Supplies the same ordered engine update to UI and Commentary. Publishes results before the recap completes. |
| Pet creation and review (Pet) | Draft revision, conflicts, validated card, and artwork source | Returns the confirmed card and sprite together. Existing artwork can be reused for replay and habit-only changes. |
| Race engine (Engine) | Timed inputs, sequential habits, movement, events, and finish order | Returns read-only snapshots, ordered new events and the completed race record. The same inputs and seed, if used, must reproduce the result. |
| Race commentary (Commentary) | Event selection, phrase choices, captions and recap | Derives permitted cues from race facts and checks freshness before display and speech. |
| Browser speech (Speech) | Device voice status, one active job and one waiting highlight | Speaks eligible calls. Cancels the full job on mute, including any remaining recap sentences. |
| Local AI API (API) | Validation, provider credentials, model calls and safe errors | Six operations cover transcription, interpretation, sprite generation, opening and routine lines, live highlights, and recap. |

Session takes the confirmed pet from Ready through preparation, countdown, racing and results. The browser associates each request with its draft or race and rejects late work. Back returns to Ready, replay creates a fresh race with the same pet, and Restart clears the session.

## Realtime commentary

During preparation the model selects compatible phrases from a fixed vocabulary. The browser shows the opening at countdown and matches routine captions to logged events. Only a pass into first involving the player from two seconds onward can trigger a live highlight. A change of leader or an event age over three seconds invalidates it. The [service sequence](services.md#select-display-and-speak-commentary) distinguishes the single live request from the single waiting spoken highlight.

If Sam mutes while the dog dips toward the snack, active speech and queued audio stop immediately. Racers and captions continue. Unmute starts with the next eligible line. A missing device voice leaves sound status and captions visible. Finish clears in-race chatter before the recap is offered for speech.

## Traceability and review scenarios

The IDs below follow the [approved stories](../user-stories/stories.md) and [requirements](../requirements/requirements.md). Each row identifies where the team can inspect a design decision and what a test should observe.

| Story | Outcome | Principal components | Requirements | Review scenario |
|---|---|---|---|---|
| US-01 | Create or select an example | UI, Pet | FR-01, NFR-03, NFR-04, NFR-06 | Compare Undo, eraser and Clear Canvas. An example opens with editable source and draft. Reinterpret only when the source changes. |
| US-02 | Speak and correct a transcript | UI, Pet, API | FR-01, NFR-04, NFR-05, NFR-06 | Record on demand, release tracks, edit a misheard word, and interpret the reviewed transcript alone or with other inputs. |
| US-03 | Review and resolve conflict | Pet, API | FR-02, FR-05, FR-09, NFR-04, NFR-06 | Decorative wings stay visible. Edit the card locally. A failed interpretation keeps the source for retry with Create pet. |
| US-04 | Keep original artwork | Pet, UI | FR-03, FR-05, NFR-06 | Draw a distinctive wing, then change a habit. The same sketch remains the animated static sprite. |
| US-05 | Generate a described racer | Pet, API | FR-01, FR-03, FR-09, NFR-05, NFR-06 | Reuse artwork for habit edits. After image failure, retain the edited card for retry with Confirm pet. |
| US-06 | See autonomous habits | Engine, UI | FR-04, FR-05, NFR-01, NFR-03, NFR-06 | Three pets use the same rules on the fixed course. Observe a snack pause, then a still-eligible chase. A pet with no habits also finishes. |
| US-07 | Cheer at most once | Session, Engine | FR-04, NFR-01, NFR-06 | Queue a valid Cheer behind a habit. Distinguish acceptance from a boost. Repeated input cannot grant another. A round with no cheer still reaches the result. |
| US-08 | Follow opening and routine calls | Commentary, API, Speech | FR-06, FR-07, NFR-02, NFR-05 | Show the opening once at countdown after artwork and lines are ready. Display the snack line only on a matching logged event. |
| US-09 | Follow live highlights | Engine, Commentary, API | FR-06, NFR-01, NFR-02, NFR-05 | Hold an overtake call until the lead reverses. Discard the obsolete line while the race and cheer control continue. |
| US-10 | Hear and mute during the race | Commentary, Speech, UI | FR-06, FR-07, FR-09, NFR-02, NFR-06 | Hear the snack call while the dog dips. Mute mid-line and verify racers and text continue. With no voice, show captions and sound status. |
| US-11 | See the official result | Engine, Session, UI | FR-04, FR-08, NFR-01, NFR-02, NFR-06 | Show the three finishers in engine order immediately. A pending live response or recap cannot change or delay the ranking. |
| US-12 | Understand the recap | Commentary, API, Speech | FR-07, FR-08, NFR-01, NFR-05 | Use the final log to explain a recorded pass during the pause. With no player pass, check a recorded player habit when available. Verify the final spoken sentence. |
| US-13 | Replay the confirmed pet | Session, Engine, Commentary | FR-03, FR-04, FR-07, FR-08, NFR-02, NFR-05, NFR-06 | Retain card and sprite. A new race identity starts with an empty log and a fresh cheer. Old text and speech are ineligible. |
| US-14 | Restart after failure | Session, Pet, Commentary, API | FR-09, NFR-02, NFR-04, NFR-06 | Fail a required sprite request. Identify the step, restart, select the example, and discard any late completion from the old session. |

## Local runtime, cost, and verification

The selected runtime is vanilla TypeScript with Vite and HTML5 Canvas in the browser, backed by Node.js, npm, and a loopback Express server. Show which inputs will be sent to OpenAI before submission, including a clip before transcription. Keep API credentials server-side, enforce media types and limits, validate model data, and display generated text as plain text. Keep submissions in session memory. Log usage counts and error categories only as needed, excluding player content and generated output. Request `store: false` for Responses calls. Local cleanup and provider retention have separate scopes.

The $20 budget includes $5 reserved for rehearsal and the demo. Bundle the computer racers, skip initial interpretation for prepared examples, generate a sprite only when needed, and reuse it for the same confirmed appearance. Use mocks for routine development. Vitest examples and partial fast-check properties cover the pure engine and data transformations. Playwright exercises the player journeys with mocked provider and speech boundaries. The [team rehearsal report](../../construction/plans/build-and-test-review-questions.md#rehearsal-evidence) covers live access, microphone permission and perceived performance. Exact timings and costs remain unreported. Resiliency and Security Baselines are off. The approved privacy and error requirements apply.

**Scope and tuning.** The [requirements](../requirements/requirements.md#scope-boundaries-and-open-decisions) distinguish implemented rules from open balance observations. Extra courses and same-device multiplayer remain optional after the core demo. Online multiplayer, accounts, a pet database, persistent care or training, an AI race director, hosted speech generation, and per-pet skeletal or video animation are outside the MVP.

## Supporting artifacts

- [Components](components.md) defines responsibilities, state ownership, and public boundaries.
- [Component methods](component-methods.md) specifies data types, inputs, outputs, errors, and six local API operations.
- [Services](services.md) traces confirmation, race preparation, commentary, results, replay, and failure recovery.
- [Component dependency](component-dependency.md) provides the call matrix, two data-flow diagrams, and text equivalents.

Group 22 approved the five design artifacts and authorized Units Generation on November 24, 2026. See the [approval record](../../audit.md#application-design--artifact-approval).
