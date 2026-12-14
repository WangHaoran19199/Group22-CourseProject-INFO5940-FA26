# U-01 code generation record

**Scope** — Pet creation and review, US-01 through US-05. First implementation committed December 5, 2026 at `2c20626`. This file was reconstructed on December 10. Its completed checkboxes mean the listed files exist in that commit. The area lead's original [checklist](../pet-creation/code-generation-plan.md) and [audit](../../audit.md#pet-creation--imported-december-5-activity) supply the history. Evidence of prior file-by-file plan approval has not been established.

## First implementation

1. [x] Set up local development and builds in `.env.example`, `.gitignore`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, and `DEVELOPMENT.md`.
2. [x] Define the pet inputs, results, and artwork in `src/shared/api-pets.ts`, `src/shared/pet.ts`, `src/shared/pet-validation.ts`, `src/shared/result.ts`, `src/shared/sketch.ts`, and `src/shared/pet-mock.ts`.
3. [x] Add browser orchestration, drawing, examples, recording, and transport in `src/browser/pet/pet-service.ts`, `src/browser/pet/drawing-pad.ts`, `src/browser/pet/strokes.ts`, `src/browser/pet/examples.ts`, `src/browser/pet/recorder.ts`, and `src/browser/client/pet-api.ts`.
4. [x] Add the creation screens in `src/browser/index.html`, `src/browser/main.ts`, `src/browser/styles.css`, `src/browser/ui/dom.ts`, and `src/browser/ui/pet-creation-view.ts`.
5. [x] Serve pet requests in `src/server/index.ts`, `src/server/app.ts`, `src/server/usage-log.ts`, `src/server/pets/router.ts`, `src/server/pets/provider.ts`, `src/server/pets/openai-provider.ts`, and `src/server/pets/sprite-style.ts`.
6. [x] Add tests in `tests/unit/openai-provider.test.ts`, `tests/unit/pet-service.test.ts`, `tests/unit/pet-validation.test.ts`, `tests/unit/sketch.test.ts`, `tests/unit/strokes.test.ts`, and `tests/e2e/pet-creation.spec.ts`.

[Code summary and review evidence](../u-01/code/pet-creation-summary.md)

## Amendment approval

- [x] Record the team decision to include the verified creation fixes and the record repair in one amendment pull request.
- [x] Record approval of the applicable amendments to the design. The team selected A for all four [design questions](u-01-pet-creation-amendment-design-questions.md).
- [x] Prepare the new affected-file plan below.
- [x] Obtain explicit [approval of the affected-file plan](u-01-pet-creation-code-generation-questions.md).
- [x] Execute the approved plan and verify the affected behavior.
- [x] Record the team's [code review of the amended slice](u-01-pet-creation-code-review-questions.md). The team selected A and approved the US-01 through US-05 code and verification.

## Affected-file plan for the PR #2 amendment

**Status** — Approved, implemented, verified, and accepted in team code review on December 10, 2026. Verification is recorded in the [code summary](../u-01/code/pet-creation-summary.md#amendment-verification). The amended slice is ready for the follow-up pull request. It covers the six approved fixes for US-01 through US-05, through the existing `ConfirmedPet` handoff. It keeps the current loopback routes, mock and OpenAI providers, shared pet data, and package set. The work has no database or deployment dependency. The “Remove the wings” behavior, final upload-format decisions, and race integration are outside this amendment.

1. [x] **Microphone lifetime · US-02, NFR-04.** Modify `src/browser/pet/recorder.ts` and `src/browser/ui/pet-creation-view.ts`. Permit only one pending permission attempt, associate it with the Describe screen, and release tracks that arrive after cancellation. Leaving Describe, starting over, or disposing of the view retires the active attempt. Preserve manual and timed Stop within Describe, editable transcripts, and the existing recording limits. A late result cannot alter a newer attempt. When permission or recorder startup fails, release acquired media and restore a usable Record control.
2. [x] **Confirmation and image disclosure · US-03–05, NFR-04.** Modify `src/browser/pet/pet-service.ts` and `src/browser/ui/pet-creation-view.ts`. Share the artwork selection rule between the actual confirmation and the disclosure. Show before Confirm when the chosen appearance can be sent to OpenAI for image generation. The browser-only mock uses a local image. Keep the labels for the other transfers. Disable editing and repeat confirmation during pending artwork generation while keeping navigation available. Give each confirmation its own cancellation signal and combine it with the existing draft cancellation where needed. Preserve existing callers that supply only a draft and optional previous pet. Ignore late successes and errors when leaving Check, starting over, or superseding the draft. Preserve the existing drawing priority and reuse of artwork after habit-only edits.
3. [x] **Editable prepared-example source · US-01, US-05.** Modify `src/browser/ui/pet-creation-view.ts`. Load the bundled source into Describe when an example is selected and clear inputs left by an earlier draft. Record the bundled input snapshot so unchanged examples still open the bundled card and artwork offline. Require explicit reinterpretation when drawing, text, or transcript differs from that snapshot. Start a fresh interpretation when an edited source is submitted.
4. [x] **Private browser handoff · NFR-04.** Modify `src/browser/main.ts`. Remove the player-derived card and artwork from console logging and keep the existing confirmation callback available for integration.
5. [x] **Portable run and test commands · US-01–05, NFR-03.** Modify `package.json`, `src/server/index.ts`, `vite.config.ts`, and `playwright.config.ts`. Supply the one-origin demo's production setting through a portable command argument and keep production settings for Express. Add a Vite mock mode and an npm script for browser-only, no-key development. Start the Playwright mock server on a dedicated loopback port and require the configured server to start, so tests cannot accidentally use a developer's existing app. Modify `DEVELOPMENT.md` and `README.md` with working commands for this slice, the mock and live setup, and existing test commands.
6. [x] **Targeted regression tests · US-01–05, NFR-06.** Extend `tests/unit/pet-service.test.ts` for drawing and reuse decisions, generated image disclosure conditions, and canceled or superseded confirmation responses. Add `tests/unit/recorder.test.ts` for delayed and rejected permission, cancellation, and the audio transport round trip on generated byte input. Extend `tests/e2e/pet-creation.spec.ts` to cover editable example source, untouched example reuse, changed source requiring interpretation, available navigation and locked fields during image generation, relevant disclosure, and the absence of player content in the console. Use mock AI and synthetic or controlled browser audio.
7. [x] **Verify and update the shared record.** Ran the type check and build, unit suite, Playwright with its own server, and the documented demo startup in mock mode. The [code summary](../u-01/code/pet-creation-summary.md#amendment-verification) records the environment, results, and unverified target checks. Updated the shared audit and state and [presented the amended slice for team code review](u-01-pet-creation-code-review-questions.md). Whole-product Build and Test will run when U-01 implementation is complete.

### Property-based testing

Layer generated examples over the existing unit tests where the approved partial rules apply. The recorder test will verify the application-owned audio transport round trip (PBT-02). Exercise stable selection of matching artwork and retain existing habit invariants (PBT-03). Use bounded byte arrays and valid domain fixtures (PBT-07), retain fast-check's shrinking and seed reporting (PBT-08), and run them with Vitest (PBT-09). The prior review found no committed CI evidence. The amendment records local results within PR #2. The Resiliency and Security Baselines remain disabled, and NFR-04 still applies.

## Affected-file plan for the PR #3 follow-up

**Status** — Group 22 approved all six steps in [answer A](pr3-follow-up-code-generation-questions.md) and [approved the implemented changes](pr3-follow-up-code-review-questions.md). Canvas Undo and the two creation retry messages are in the local working tree on `fix/pet-creation-review-fixes-dec10`. The changes fit the browser Pet and UI components in U-01 and use the existing `PetApi`, `OperationError`, drawing export, and confirmation contracts. Ready through race results is assigned to the next Construction work beyond US-01 through US-05. [Requirements](../../inception/requirements/pr3-follow-up-requirements.md) · [Approved workflow](../../inception/plans/execution-plan.md#pr-3-follow-up-execution-plan)

### Design decisions

- **Undo removes the latest visible stroke.** Use the current stroke list in drawing order. Redraw and notify the creation view through the change callback used by the eraser and Clear Canvas. This refreshes the stroke count and progress guards, and the existing export reads the same updated list. If Undo removes an active stroke, end it so it cannot receive later pointer updates.
- **Retry guidance belongs beside the existing action.** For a failed interpretation request on Send, use “We couldn’t interpret your pet. Select Create pet to try again.” For a failed image request on Check, use “We couldn’t create your pet’s image. Select Confirm pet to try again.” Use the screen's request context for provider and network failures. Preserve specific input and conflict guidance and suppression of superseded results. Keep the drawing, description, transcript, and card edits available for retry.
- **Test failures at the mock boundary.** Intercept a single method call on the browser's `MockPetApi` from the Playwright test. On retry, call through to the original mock implementation. Keep failure injection in test code.

### Implementation and verification

1. [x] **Drawing behavior · US-01, FR-01.** Update `src/browser/pet/drawing-pad.ts`. Remove the last visible stroke when present, end it if still active, redraw, and notify once. An empty Undo does nothing. Retain existing eraser, Clear Canvas, and export behavior.
2. [x] **Draw toolbar and retry messages · US-01, US-03, US-05, US-14.** Update `src/browser/ui/pet-creation-view.ts`. Add a native **Undo** button with a stable test ID beside Clear Canvas and refresh its disabled state from the stroke count. In Send and Check, display the appropriate retry guidance for interpretation or image generation. Keep alert regions, loading controls, state retention, field validation, and cancellation paths working through the existing flow.
3. [x] **Drawing invariant · NFR-06.** Add `tests/unit/drawing-pad.test.ts` with a small canvas fixture and fast-check. Generate valid stroke sequences, including the empty case and repeated Undo. Check the surviving drawing order and count through the real pad and verify that an empty Undo emits no change. Keep the existing stroke-helper tests.
4. [x] **Player journeys · NFR-04, NFR-06.** Extend `tests/e2e/pet-creation.spec.ts`. Verify that Undo removes the second of two distinguishable strokes, that the confirmed sprite contains only the first, and that Undo is disabled on an empty canvas. Inject one interpretation failure and one image failure. Verify the alert text, enabled retry action, retained inputs or card edits, and successful recovery. Keep existing coverage for conflicts and abandoned confirmation and check that superseded work stays silent.
5. [x] **Branch verification.** TypeScript and the build passed with Node.js 24, and all 52 unit tests passed with Vitest's thread pool. Playwright discovered 16 scenarios. Windows blocked its automated launcher, so the drawing and both retry journeys were verified in a local browser with mock data. [Verification results](../u-01/code/pet-creation-summary.md#pr-3-follow-up-verification)
6. [x] **Handoff and code review.** Updated the frontend design and code summary, reviewed the delivered behavior against the approved requirements and story criteria, recorded the results in the audit and state, and presented the changes for [team code review](pr3-follow-up-code-review-questions.md). Full U-01 Build and Test follows completion of the unit.

### Extension checks

| Rule | How this plan addresses it |
| --- | --- |
| PBT-02 | Inapplicable. Undo removes a stroke and the existing cropped raster export is lossy. Neither change introduces a conversion with a logical inverse. |
| PBT-03 | Check deletion of the latest stroke and preservation of the contents and order of earlier strokes in Step 3. Verify retry copy in the browser journeys. |
| PBT-07 | Generate bounded canvas coordinates and valid brush and color choices, with empty and nonempty sequences. |
| PBT-08 | Use fast-check's standard shrinking and failure output in the existing test runner. Record local results and any remaining CI evidence gap. |
| PBT-09 | Use the existing Vitest and fast-check configuration. |

The Resiliency and Security Baselines are disabled. NFR-04 continues to govern player input and error handling.
