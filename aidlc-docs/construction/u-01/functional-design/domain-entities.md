# Pet creation data

**Reconstructed on December 10, 2026** from [the shared types](../../../../src/shared/pet.ts) and [approved method contracts](../../../inception/application-design/component-methods.md).

| Data | Purpose and ownership |
| --- | --- |
| `CreationInput`, `Drawing`, `AudioClip`, `Transcript` | Browser owns drawing, text, and transcript. The recording is a separate temporary input sent to transcription. The drawing is the exported PNG with canvas dimensions and stroke count. |
| `Appearance`, `DraftCard`, `Conflict`, `CardEdit` | The draft combines appearance, zero to two catalog habits, and clarification questions. The Pet service validates local card edits and answers. |
| `PreparedExample`, `PetDraft` | A bundled example supplies source, draft card, and artwork. The Pet service tracks the current session and draft revision. The view tracks input fields and controls. |
| `ConfirmedCard`, `ConfirmedPet`, `Sprite` | The confirmed card includes selected answers and visual motion. The confirmed pet pairs that card with an image and records its session and revision. The artwork origin says drawing, generated, or example. |
| `Result`, `OperationError` | Operations return either a value or a categorized error. User-facing errors use plain text. |

The implementation proposes `snack-stop`, `chase-burst`, `post-scratch`, and `nap-slowdown` as the initial habit IDs. This reconstruction records the IDs used by PR #2. It assigns no race behavior and makes no contract change.
