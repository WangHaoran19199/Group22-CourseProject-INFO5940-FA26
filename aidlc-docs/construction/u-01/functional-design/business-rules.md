# Pet creation rules

**Reconstructed on December 10, 2026** from original code and the [approved rules](../../../inception/requirements/requirements.md).

1. Require at least one nonempty drawing, typed description, or edited transcript before interpretation. Selecting a prepared example copies its source, card, and artwork without an interpretation request.
2. Filter interpretation to supported habits with no duplicates and cap the list at two. Require each retained clarification to use one of its listed answers. A card with no special habits is valid.
3. For a legless drawing, the model can request movement clarification. The app replaces that question with walk, hop, roll, and float. This field describes visual movement. The drawing is preserved as submitted.
4. Confirm the card and artwork as one pair. Prefer the player's image, then artwork keyed to matching appearance, then one new static image. A change confined to habits keeps the artwork.
5. Keep superseded replies from replacing another draft. The original code checks the draft revision when a new draft is chosen or the service resets. The proposed amendment addresses edits and navigation during the same confirmation.
6. A decorative-wings answer should retain the visual wings within existing behaviors. The original card records answers as labels. It leaves the effect of “Remove the wings” undecided, as the area notes record.

## Approved amendment design

- Temporarily disable card editing while confirmation generates artwork. The player can still leave Check. A result from a confirmation that the player left cannot publish Ready, change the draft, or replace a later result. A failed request returns control to the current card so the player can try again.
- Show the bundled source in Describe. Unedited source keeps the example's bundled card and artwork available without an interpretation request. A changed source follows the fresh-input flow and needs a new interpretation before it can be confirmed.
- Reuse submitted or matching artwork under the same rule as the original design. When confirmation will generate artwork, show the player that the confirmed appearance can be sent to OpenAI before the Confirm action.

[December 10 decisions](../../plans/u-01-pet-creation-amendment-design-questions.md)
