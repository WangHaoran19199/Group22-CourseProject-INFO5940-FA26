# U-01 quality design plan

**Scope** — US-01 through US-05. Reconstructed on December 10, 2026. This records the mechanisms found in the original implementation and the proposed mechanisms for review fixes.

- [x] Trace privacy, input checks, outdated responses, model waits, cost, and local run instructions to their owning components.
- [x] Record limitations and propose controls for the confirmed defects in the approved scope.
- [x] Review the applicability of the enabled partial property-based testing rules.
- [x] Record team review of the selected controls and unresolved verification items on December 10, 2026.

[Quality design](../u-01/nfr-design/nfr-design-patterns.md) · [Component responsibilities](../u-01/nfr-design/logical-components.md)

## Race and Session

**December 15, 2026 · NFR Design · individual approval recorded**

The requester [approved the NFR requirements and technology stack individually](u-01-race-session-nfr-requirements-review-questions.md). The [execution plan](../../inception/plans/execution-plan.md#construction-forecast-for-december-16) calls for patterns and component responsibilities within U-01. The December 10 record above remains specific to pet creation.

**Step 5 check.** The [individual response](../../audit.md#race-and-session-individual-nfr-design-decisions) selects A for Q1–Q5. All five answers are clear and compatible. Q1 preserves an inactive creation view for Back. Q2 retires only the current race unless the whole session ends. A full restart also destroys the suspended view and clears all prior session data. Q3–Q5 retain direct drawing, explicit field selection and sequential offline measurement. No clarification is needed. The later [individual approval](u-01-race-session-nfr-design-review-questions.md) covers both documents. Group 22 agreement remains separate.

[Individual approval of both documents](u-01-race-session-nfr-design-review-questions.md) · [NFR design patterns](../u-01/nfr-design/nfr-design-patterns.md#race-and-session) · [Logical components](../u-01/nfr-design/logical-components.md#race-and-session)

### Plan checklist

- [x] Read both [NFR requirements](../u-01/nfr-requirements/nfr-requirements.md#race-and-session) and [technology decisions](../u-01/nfr-requirements/tech-stack-decisions.md#race-and-session). Check the approved [handoffs](../../inception/application-design/unit-of-work-dependency.md#internal-handoffs), functional design, existing controls and merged Ready behavior.
- [x] Map all five design categories to unresolved choices for US-06, US-07, US-11, US-13 and US-14. Keep the local runtime and existing targets.
- [x] Prepare and validate one set of questions in this plan.
- [x] Record and validate all five individual selections. No clarification was required.
- [x] Extend [NFR design patterns](../u-01/nfr-design/nfr-design-patterns.md) with the selected patterns and verification approach for NFR-01 through NFR-06.
- [x] Extend [logical components](../u-01/nfr-design/logical-components.md) with ownership, lifetimes, data boundaries and the mock handoff. Keep shared decisions open until confirmed.
- [x] Check both artifacts against the approved targets and extension scope. Present the prescribed NFR Design review.
- [x] Record [individual approval B](../../audit.md#race-and-session-individual-nfr-design-approval) before reassessing Infrastructure Design applicability. A separate code-generation plan must be approved before implementation.

### Scope of this batch

The [demo checks](../u-01/nfr-requirements/nfr-requirements.md#demo-laptop-targets), [reliability rules](../u-01/nfr-requirements/nfr-requirements.md#reliability-and-isolation), [balance experiment](../u-01/nfr-requirements/nfr-requirements.md#balance-experiment) and [evidence requirements](../u-01/nfr-requirements/nfr-requirements.md#data-and-evidence) apply to every option. These are targets awaiting implementation and measurement.

The [Commentary items](../u-01/functional-design/domain-entities.md#items-for-commentary-confirmation) remain open, including live timeout ownership, field names, terminal cheer representation, event timing, freshness, speech cutoffs, optional highlight failures and fixture agreement. Use controlled mock responses and fake speech. Preserve distinct evidence for unused Cheer, acceptance without acceleration and a boost that started.

The [extension configuration](../../aidlc-state.md#extension-configuration) keeps both optional baselines off. Project recovery and privacy requirements still apply. Partial PBT retains fast-check with Vitest. Carry the [identified properties](../u-01/functional-design/business-rules.md#testable-properties) into code planning. No PBT rule has a separate NFR Design gate.

### How to respond

The five recorded answers below are individual design inputs. Approval of the resulting documents is separate.

[1 · Ready](#question-1) · [2 · Late responses](#question-2) · [3 · Rendering](#question-3) · [4 · Privacy](#question-4) · [5 · Simulation](#question-5)

## Question 1

**Logical components · NFR-03, NFR-06**

How should Start Race preserve the creation screen for Back to Ready?

The [entry point](../../../src/browser/main.ts) leaves confirmation unconnected. The [creation view](../../../src/browser/ui/pet-creation-view.ts) calls Pet directly, listens for hash changes and resets Pet on disposal. Both options route actions through [SessionPort](../../inception/application-design/component-methods.md#session), with one active navigation owner. Restart must still discard the entire session.

A) **Recommended.** Keep the creation view mounted but inactive during a race. Adapt its Pet actions to Session, suspend creation navigation and release capture. Keep the current confirmation in Session. Back can restore the drawing and edits without rebuilding the pad. This limits changes before the demo but requires checking that hidden controls and listeners stay inactive.

B) Detach the creation view when leaving Ready and rebuild it from in-memory state on Back. Separate view disposal from session reset. This reduces inactive UI state but requires restoring the drawing, edit history and form values and adds regression risk.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 2

**Resilience patterns · NFR-01, NFR-02**

How should Session retire asynchronous work when a player leaves a round?

Keep the operation tied to the current session, race and attempt. Reject stale successes, errors and speech callbacks even if cancellation fails. Preserve the 5-second notice and 15-second failure in mocks, with no automatic retry. On the terminal update, retire race chatter through `finish` exactly once and keep the current recap eligible. A late recap must never interrupt a replay.

A) **Recommended.** Give each race one cleanup routine for timers, animation, subscriptions and pending operations. Invalidate its identity first, then stop local work and call Commentary’s `clearRace` once on Back, replay or restart. One place to check makes repeated replay easier to verify. Keep creation resources outside that routine.

B) Give each phase its own cleanup routine. Invalidate its operation on exit and hand off only the resources still needed by the next phase. This releases resources earlier but requires more transition checks, especially when Results still needs the recap subscription.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 3

**Performance patterns · NFR-01, NFR-02**

How much of the side-scrolling scene should the renderer prepare in advance?

Keep the original sprites ready before Go. Draw authoritative positions with the approved tracking camera. Keep the controls and captions outside the moving scene. After a hidden interval, process all elapsed steps and show only the current state. No skipped engine steps or delayed result publication.

A) **Recommended.** Draw only visible scenery and landmarks directly on one Canvas each frame using reusable shapes. This keeps resize and reduced-motion behavior simple. Check frame intervals on the demo laptop before adding caching.

B) Pre-render static scenery in reusable Canvas sections and composite visible sections with the moving racers. This can reduce repeated drawing for detailed backgrounds but costs memory and requires refreshing sections when scale or window dimensions change.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 4

**Security patterns · NFR-04, NFR-05**

How should the browser prevent private creation data from reaching Commentary?

Only permitted race facts may cross the [Session handoff](../u-01/functional-design/domain-entities.md#shared-contracts). Exclude player media, transcripts, raw creation text, secrets and private session data. Keep server validation and plain-text rendering in either option. Shared field names remain pending.

A) **Recommended.** Construct each outgoing object from an explicit list of permitted fields, including nested racer and event fields. Test the mock boundary with synthetic private fields and assert that none cross. This keeps the live update path small and avoids copying the whole confirmed pet.

B) Also check outgoing objects against a runtime field list before delivery. Withhold invalid payloads without logging their contents. Keep Engine running independently. This catches unexpected fields during play but adds checks on frequent updates and requires maintaining the runtime list alongside the shared types.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Question 5

**Scalability patterns · NFR-03, NFR-06**

How should the offline balance check handle the larger seed set without accumulating race logs?

Live capacity stays at one three-pet race on the laptop. The only larger workload is the offline comparison, with 1,100 matched groups and 4,400 primary races initially. Keep all four trials in a group together. Expansion to 500 seeds per habit set precedes any tuning proposal. Neither option uses rendering, network calls or paid AI.

A) **Recommended.** Run one matched group at a time in a dedicated local test run. Accumulate counts and duration samples, retain concise failure details and release full logs after each group. This gives predictable memory use and easy reproduction. The expanded comparison may take longer.

B) Partition the same groups into a small number of independent test batches using the existing runner. Combine results in stable group order and reject missing or duplicate groups. This may shorten large runs but increases peak memory and adds bookkeeping for the two group-based metrics.

X) Other (please describe after [Answer]: tag below)

```text
[Answer]: A
```

## Commentary and Audio

- [x] Map deadlines, disclosure and speech limits to the existing Session boundary.
- [x] Specify cancellation, evidence checks and test seams.
- [x] Review patterns and components together.

## Question 6
How should the model share control with the race engine?

A) Keep the engine authoritative. Constrain generated lines to event-specific choices and fill names and positions locally.
B) Allow free text with a weaker check for names and positions.
X) Other.

[Answer]: A approved by the team. A free sentence can still contradict the log.

## Question 7
How should the demo handle missing browser speech?

A) Keep captions and show voice status. Use a fake speaker in automated tests.
B) Add a paid speech service.
X) Other.

[Answer]: A approved by the team. This follows the approved budget and caption requirements.
