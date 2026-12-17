# U-01 Commentary and Audio · Functional Design review

[Lead choices](u-01-functional-design-plan.md#commentary-and-audio) · [Rules](../u-01/functional-design/business-rules.md#commentary-and-audio) · [Flow](../u-01/functional-design/business-logic-model.md#commentary-and-audio) · [Shared data](../u-01/functional-design/domain-entities.md#commentary-and-audio) · [View](../u-01/functional-design/frontend-components.md#commentary-and-audio)

## Question 1

Can the team approve the following scope for US-08, US-09, US-10 and US-12?

- Batch the opening and routine lines before Go. Only an actual boost counts as acceleration.
- Allow at most two live calls and one in flight. From 2,000 ms onward, select only changes of first place involving the player. Require continuous leadership and a maximum age of 3,000 ms at display and speech start.
- Keep the existing engine and mock exchange. Retain captions on mute. Show official places first and a log-grounded recap when ready. Discard retired work.

A) Request changes.
B) Approve this design as a team and move to NFR Requirements.
C) Individual review only. Leave team review open.
X) Other (describe below).

[Answer]: B — Team approval relayed by Ken. See [audit](../../audit.md).
