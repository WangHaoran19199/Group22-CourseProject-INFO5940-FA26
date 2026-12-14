# Pet creation behavior

**Reconstructed on December 10, 2026** from PR #2 at `2c20626`. This covers the creation portion of U-01. [Approved story criteria](../../../inception/user-stories/stories.md) · [Area notes](../../pet-creation/functional-design.md)

| Story | Behavior at the reviewed commit | Open issue in the approved amendment scope |
| --- | --- | --- |
| US-01 | Start a draft from a sketch, typed words, editable transcript, or any combination. Erase one stroke or clear the pad. Prepared examples open the same card review with bundled artwork. | The bundled source description is held by the service, but opening Describe from the example leaves the text editor empty. |
| US-02 | Request microphone permission after Record. Stop manually or after the time limit, send audio for transcription, and expose the words for editing. The ordinary stop path releases capture. | Permission can finish after leaving the screen and start capture there. |
| US-03 | Review and edit name, appearance, supported habits, and conflict answers. A ready card requires zero to two supported habits and an answer to every retained question. | An in-progress image request can confirm an earlier card after the player edits a habit. |
| US-04 | Choose the submitted drawing as the artwork, including when text or speech was also supplied. Confirmation preserves the cropped transparent image from the drawing pad. | Review stops at the confirmed artwork handoff. |
| US-05 | Generate one static image from the confirmed appearance when an original drawing or matching artwork is unavailable. Match prior artwork by appearance to reuse it after habit-only changes. | The confirmation screen omits disclosure that edited appearance will be sent for image generation. |

The `PetService` pairs `ConfirmedCard` with a sprite before the Ready screen receives it. The [amended behavior and verification](../code/pet-creation-summary.md#amendment-behavior) address the recorded review gaps. The semantics of “Remove the wings” and actual upload-format verification remain open design items beyond the six fixes selected in option A.
