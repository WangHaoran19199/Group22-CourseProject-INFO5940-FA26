# U-01 Functional Design review · Race and Session

**Approved individually on December 15, 2026.** The requester selected B for the four Race and Session artifacts within U-01 and authorized NFR Requirements. See the [approval and full response](../../audit.md#race-and-session-individual-functional-design-approval) and [13 individual selections](u-01-functional-design-plan.md#race-and-session). No Group 22 approval, Commentary agreement or authorization for application code is implied.

| Review item | Where to check |
| --- | --- |
| US-06, US-07 · Can Biscuit finish eating, chase a rival and then use a queued cheer? | [Rules and balance checks](../u-01/functional-design/business-rules.md#initial-playtest-values) and [visible cues](../u-01/functional-design/frontend-components.md#distinguishing-the-actions-without-narration) |
| US-11 · Are close finishes and late highlights handled consistently? | [Order and tiebreaks](../u-01/functional-design/business-rules.md#clock-ordering-and-official-places) and [mock exchange](../u-01/functional-design/domain-entities.md#mock-exchange) |
| US-13, US-14 · What survives Back, replay and restart? | [Transitions and failure behavior](../u-01/functional-design/business-logic-model.md#reusing-or-leaving-the-round) |
| Cross-area handoff · What remains open? | [Shared contracts](../u-01/functional-design/domain-entities.md#shared-contracts) and [items for Commentary confirmation](../u-01/functional-design/domain-entities.md#items-for-commentary-confirmation) |

The within-step input example, pass timing after equality, camera details and balance comparison method were included in this review. Parameters are starting values for later playtesting. The [testable properties](../u-01/functional-design/business-rules.md#testable-properties) specify intended checks. No implementation or runtime verification is claimed.

## Question 1

How should U-01 proceed after review of these four Race and Session Functional Design artifacts?

A) Request Changes. Identify the document and the requested change after the answer tag.

B) Continue to Next Stage. Explicitly approve this Functional Design for Race and Session and proceed to NFR Requirements.

X) Other (please describe after [Answer]: tag below). Use this for feedback that needs clarification. It leaves the same review open.

```text
[Answer]: B
```

### Conditions to carry forward

- Compare the same race with and without cheering across seeds, habit combinations and activation times. Measure changes of place, wins and finish time. Keep all tuning provisional until tested.
- At the player's finish, distinguish no accepted cheer, an accepted cheer with no boost before the crossing, and an actual boost. Require the UI, ordered log and Commentary input to agree. A press alone cannot justify attributing acceleration.
- Keep the [unresolved handoff details](../u-01/functional-design/domain-entities.md#items-for-commentary-confirmation) open for the Commentary developer, including the exact representation of terminal cheer outcomes. This review settles no shared field names.
