# U-01 pet-creation design review

Option A in the [scope decision](pr2-pet-creation-review-questions.md) covers the six confirmed fixes. Review the [functional design](../u-01/functional-design/business-logic-model.md), [quality requirements](../u-01/nfr-requirements/nfr-requirements.md), and [quality design](../u-01/nfr-design/nfr-design-patterns.md). The original behavior described in those documents is a retrospective record. The choices below govern the new amendment.

## Question 1

What should players be able to do while their approved appearance is generating an image?

A) Temporarily disable card edits while confirming, and let the player leave review when they choose. Discard an outdated confirmation after they leave. Recommended because it makes the confirmation action predictable and avoids starting extra image requests when players make quick changes.

B) Keep the card editable and invalidate the pending confirmation on the first edit. Ask the player to confirm the new card. This preserves editing during the wait and can leave an earlier paid request in progress.

C) Other (please describe after the answer tag below)

[Answer]: A

## Question 2

How should editing a bundled example's source affect its draft and artwork?

A) Keep its bundled card and artwork when the source is untouched. Show the source in Describe and require a new interpretation after the player changes it, following the same rule as a fresh pet. Recommended because edits to source affect what the card means and the untouched example remains usable offline.

B) Keep the example on its original card path. Open its source as an explicitly separate fresh draft when the player chooses to change the description. This makes the difference clear and adds a step before editing.

C) Other (please describe after the answer tag below)

[Answer]: A

## Question 3

How should the amendment handle the PR's use of the existing `tsx` tool for the TypeScript server?

A) Retain the already committed tool and document it in the technical environment. Correct the Windows start and browser-test commands with the existing tooling. Recommended because it keeps the branch's setup and introduces no new package.

B) Leave `tsx` as an explicitly pending team decision. The amendment can still make Windows commands work, with the longer-term development environment decision recorded separately.

C) Other (please describe after the answer tag below)

[Answer]: A

## Question 4

Does the team approve the reconstructed pet-creation records and the proposed design for the six fixes, subject to its choices above?

A) Approve the records at their retrospective date and proceed to the affected-file code-generation plan. The scope includes releasing delayed microphone capture, keeping confirmation and edits consistent, removing private console content, disclosing image transfers, exposing example source, and making the Windows commands work.

B) Request changes to the documents or proposed design before planning implementation. List the affected section and requested change below.

C) Other (please describe after the answer tag below)

[Answer]: A
