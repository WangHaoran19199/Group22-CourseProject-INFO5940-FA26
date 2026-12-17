# PR #3 follow-up requirements

**Status** — Group 22 approved Canvas Undo and step-specific creation errors in [answer B](pr3-follow-up-requirements-questions.md), then scheduled Start Race for the next Construction work beyond US-01 through US-05. This addendum supplements the [approved requirements](requirements.md) and [user stories](../user-stories/stories.md).

## Approved changes

The team reached Ready in mock mode on both pull requests. The approved follow-up covers drawing edits and recovery from two pet creation requests. The existing local runtime, data-handling rules, and test framework cover both changes.

| Follow-up | Proposed behavior | Acceptance check | Requirements and stories affected |
| --- | --- | --- | --- |
| Canvas Undo | Add **Undo** to remove the most recent visible stroke. Disable it when there are no strokes to undo. Keep the canvas preview and exported artwork in sync. | Draw two distinguishable strokes and undo once. The first stroke remains visible and appears in the confirmed sprite. Undo the last stroke and verify the blank canvas follows the existing input rules. | Adds Undo to FR-01 and an observable criterion to US-01. |
| Step-specific errors | Name the failed creation step and point to the retry button. After interpretation fails, keep the inputs and prompt the player to select **Create pet**. After image generation fails, keep the edited card and prompt the player to select **Confirm pet**. Keep the creation restart path available under FR-09. | Inject one failure per operation in a browser test. Each message identifies the operation and correct button. Retrying with the same input clears the error and advances the player to the next step. | Clarifies FR-09 for the creation paths in US-03 and US-05 and addresses the creation portion of US-14. |

**Verification** — Use controlled browser failures for the two retries and test that Undo changes the drawing used for the confirmed sprite. NFR-04 applies to the error copy and input handling, and NFR-06 applies to verification.

## Construction handoff · Start Race from Ready

**Historical scope of PR #3.** The [previous amendment](../../construction/plans/u-01-code-generation-plan.md#affected-file-plan-for-the-pr-2-amendment) ends at the confirmed-pet handoff. US-03 requires confirmation before a race can start, while US-04 and US-05 establish the artwork that racing consumes. At that point, the branch had a confirmation callback and the race implementation was still pending.

Connecting Ready to a playable race with final standings on this branch would add US-06 (autonomous race) and US-11 (official finish order), and US-07 if the one-cheer interaction is included. The [approved application design](../application-design/components.md) assigns race timing and ranking to Engine and screen transitions to Session.

**Team decision** — Implement the Ready-to-race handoff in the next Construction work beyond US-01 through US-05, within formal unit U-01. Integrate Start Race with Engine, Session, and the results view. Use the confirmed card and sprite from Ready to verify two complete mock-mode journeys, one from a new pet and one from a prepared example.

**Delivered in PR #4.** Race and Session connected Ready to Start Race, official results and replay within U-01. The [browser scenarios](../../../tests/e2e/race-session.spec.ts) cover a fresh drawing and a prepared example. See the [accepted build](../../construction/build-and-test/build-and-test-summary.md).

**Extension scope** — Resiliency and Security Baselines are disabled. Partial Property-Based Testing has no implementation-level check in Requirements Analysis. Applicable rules carry forward into design, code generation, and verification.

Group 22 approved the [updated story criteria](../user-stories/stories.md) for both creation changes.
