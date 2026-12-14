# Pet creation screens

**Reconstructed on December 10, 2026** from [the view](../../../../src/browser/ui/pet-creation-view.ts) and the [approved player stories](../../../inception/user-stories/stories.md).

| Screen | Player action and responsibilities |
| --- | --- |
| Start | Read the brief game explanation. Start creation or select Biscuit, Pepper, or Hoot. |
| Draw | Draw with selected colors and brushes, erase a stroke, clear the canvas, or skip. Export the visible drawing for review. |
| Describe | Type a description, record speech, or edit the transcript. The screen may be skipped when a drawing is supplied. |
| Send | See what selected input is sent for interpretation, then submit or go back. |
| Check | Correct appearance, name, or habits, answer questions, preview any available artwork, and confirm. |
| Ready | See the accepted card and sprite. Return to review or make another pet. The PR ends at this handoff. |

The view tracks navigation with the URL hash, including browser Back and Forward. It guards later steps against missing inputs or a changed card.

The approved amendment loads the example's source into Describe and uses the same step guards as fresh input if that source changes. Check disables card fields while sprite generation is pending and keeps navigation available. Its disclosure appears when confirmation will request generated artwork. Leaving Describe retires pending microphone permission and releases capture. A record attempt that has been abandoned cannot attach a late result to a different draft. [December 10 decisions](../../plans/u-01-pet-creation-amendment-design-questions.md)

## PR #3 creation follow-up

On Draw, **Undo** removes the latest visible stroke. The stroke count, navigation guards, and exported artwork use the updated drawing. The control is disabled on a blank canvas.

On Send, a failed interpretation points to **Create pet** and retains the submitted inputs. On Check, a failed image request points to **Confirm pet** and retains the edited card. Existing input and conflict guidance still applies. Superseded requests stay silent. [Approved plan](../../plans/u-01-code-generation-plan.md#affected-file-plan-for-the-pr-3-follow-up)
