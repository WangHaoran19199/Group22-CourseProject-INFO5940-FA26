# Pet creation and review: code generation plan

**Area lead:** Wangxinzhu Zou · **Stories:** US-01 to US-05 · **Branch:** `feature/pet-creation` · **Status:** First pass generated 2026-12-05; awaiting team review.

Contracts follow the approved [component methods](../../inception/application-design/component-methods.md) (Pet and the three pet API routes). Field layouts are proposed in [functional-design.md](functional-design.md).

## Steps

- [x] Project skeleton per technical-environment.md (package.json with approved versions, tsconfig, Vite, Vitest, Playwright, `.env.example`, `.gitignore`)
- [x] Shared contracts: `Result`, `OperationError`, `CreationInput`, `DraftCard`, `CardEdit`, `ConfirmedCard`, `Sprite`, `PetDraft`, `ConfirmedPet`, `PreparedExample`
- [x] Habit catalog proposal and input limits (15 s / 2 MiB audio, 2 MiB drawing)
- [x] Validation: creation input, audio clip, model output normalization, card edits, confirmation
- [x] Prepared examples: Biscuit the dog (snack-stop, chase-burst), Pepper the cat (post-scratch), Hoot the owl (nap-slowdown)
- [x] `PetService`: loadExample, transcribe, interpret, edit, confirm, reset with draft revisions
- [x] Artwork selection: player drawing first, then matching existing artwork, then a generated sprite
- [x] Drawing pad with pen, stroke eraser, Clear Canvas, cropped transparent PNG export
- [x] Voice recorder: permission on record, 15 s auto-stop, tracks always released
- [x] Create and review screens with disclosure of what is sent to OpenAI
- [x] Step-by-step flow (start, draw, describe, send, check, ready) with Back and browser history
- [x] Cel-animation visual style from the team design reference
- [x] Drawing guidance layers 1–2: canvas guides and tips; movement question for legless drawings (`ConfirmedCard.motion`)
- [x] Clickable progress steps (back and forward; later steps lock when inputs or the card change)
- [x] Drawing colors (10 swatches, design palette first) and three brushes: pencil, crayon, marker
- [x] Compact icon how-to-play strip beside the title; (optional) tags, Skip drawing, skipped steps in progress
- [x] Browser API client (HTTP) and mock client
- [x] Express app factory, pet router, server-side validation
- [x] OpenAI adapter (`gpt-6.1-terra` with `store: false`, `gpt-image-2.6-flare`, `gpt-transcribe`), usage-only logging
- [x] Mock provider for routine development
- [x] Unit and property tests (40), Playwright journeys (7)
- [ ] Team review of the habit catalog with the race area
- [x] Live check of each input path on the area lead's own key (drawing, text, voice all pass)
- [ ] Report measured cost and latency per input path to Kelan
- [x] Doodle art direction for generated sprites (`sprite-style.ts`), re-checked on the live key
- [x] Example pets redrawn in the same sketchbook style, three examples in three styles (fineliner dog, crayon cat, brush-ink owl); mock sprites use the same renderer
- [ ] Microphone capture and transcription on the demo laptop
- [ ] Decide what "Remove the wings" changes on the card (currently recorded as a resolution only)
- [ ] Drawing guidance layer 3: race area animates `motion` (needs race-area agreement)
- [ ] Replace the how-to-play strip with a short real gameplay clip once the race exists
- [ ] Integrate with Session once the race-session area lands
