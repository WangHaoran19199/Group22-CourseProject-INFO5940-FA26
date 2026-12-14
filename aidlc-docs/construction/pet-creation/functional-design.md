# Pet creation and review: functional design notes

Construction-level decisions for the Pet component and the pet API routes. Everything else follows the approved Inception artifacts.

## Proposed field layouts

See `src/shared/pet.ts`. Summary:

| Contract | Fields |
|---|---|
| `Appearance` | `species`, `description` (≤300 chars), `features` (≤6, each ≤40 chars) |
| `DraftCard` | `name` (≤24), `appearance`, `habits` (0–2 `HabitId`), `conflicts` |
| `Conflict` | `id`, `question`, 2–4 `options`, optional `answer` |
| `ConfirmedCard` | `name`, `appearance`, `habits`, `resolutions` (question and chosen label), `motion` (`walk` / `hop` / `roll` / `float`, visual only) |
| `Sprite` | `origin` (`drawing` / `generated` / `example`), `imageDataUrl`, `sourceKey` |
| `ConfirmedPet` | `sessionId`, `revision`, `card`, `sprite` |

## Habit catalog (proposal, needs race-area agreement)

| ID | Player label | Movement effect | Prop |
|---|---|---|---|
| `snack-stop` | Snack lover | pause | snack |
| `chase-burst` | Chaser | burst | none |
| `post-scratch` | Scratcher | pause | scratching post |
| `nap-slowdown` | Sleepyhead | slow | zzz |

Trigger conditions, magnitudes, durations and tie-breaks belong to the race area.

## Business rules

1. Interpretation needs at least one of drawing, typed text, edited transcript.
2. Model output passes through `normalizeDraftCard` on the server and again in the browser. Unknown habits are dropped; at most two are kept; malformed questions are dropped.
3. Confirmation requires every conflict answered with one of its options and 0–2 catalog habits.
4. Artwork: a supplied drawing always wins. Otherwise reuse artwork whose `sourceKey` matches the confirmed appearance (example artwork or the previous confirmation). Otherwise request one generated sprite. A habit-only edit therefore never triggers image generation.
5. Every new draft increments the revision and aborts the pending request. Results, errors and edits for an older revision or session are discarded.
6. Before submission the screen names which inputs will be sent to OpenAI. The recording is disclosed before transcription.

## Drawing guidance (guide, never force or redraw)

Agreed with the area lead on 2026-12-05. FR-03 and US-04 require the player's drawing to be the racing sprite as drawn, and vision.md rules out per-pet skeletal animation, so the game never redraws or completes a drawing and never blocks a drawing for missing parts.

| Layer | Behaviour | Owner |
|---|---|---|
| 1. While drawing | Faint on-screen ground line and "runs this way" arrow (not exported), plus a tips checklist: body, head and face, legs or feet (optional), facing right. Nothing is checked or enforced. | Pet creation (done) |
| 2. At review | If a drawing shows no legs or feet, interpretation adds the `movement` question (FR-02 clarification) with fixed options walk / hop / roll / float. The answer becomes `ConfirmedCard.motion`. It never changes speed, habits or the artwork. | Pet creation (done) |
| 3. In the race | The race may animate the static sprite by `motion` (bob for hop, rotate for roll, drift for float). Visual only; Engine rules and rankings are unaffected. | Race area (proposal, needs agreement) |

## Step flow and optional inputs

Start (with a how-to-play strip based on vision.md's round) → Draw (optional) → Describe (optional if drawn) → Send → Check → Ready. The draw step's main button reads "Skip drawing" until there is a stroke. The progress bar marks steps the player skipped. Quick play with an example goes straight to Check.

## Generated sprite style

Used only when the player did not draw (FR-03). The art direction lives in `src/server/pets/sprite-style.ts`: a naive, hand-drawn black-ink doodle style chosen by the area lead, adapted to the project documents:

- Transparent background instead of white (technical environment: transparent PNG sprite).
- Ink first; colors named in the description appear as at most two flat crayon fills, so US-05's "blue, three-eared" fixture stays recognizable.
- Full body, side view facing right; no floating decorations, text or signatures, because the whole image moves on the track.
- Always an original character, never an imitation of a known cartoon or brand character.
- Style references are described in words only; no reference images are sent to OpenAI.

Bundled examples and mock sprites use the same direction, drawn by `src/shared/sketch.ts` (deterministic wobble, repeated strokes, crayon hatching) in three styles: fineliner (Biscuit), crayon (Pepper), brush ink with a crayon fill (Hoot the owl).

## Open items

- "Remove the wings" answer: record only, or also remove the feature from the card.
- Final upload limits after testing the demo browser's recording format.
- Image prompt wording and acceptable wait time after live checks.
