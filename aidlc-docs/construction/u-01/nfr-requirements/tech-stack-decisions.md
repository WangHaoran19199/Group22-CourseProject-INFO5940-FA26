# U-01 technology stack decisions

## Race and Session

**December 15, 2026 · [Approved individually](../../plans/u-01-race-session-nfr-requirements-review-questions.md).** Retain the [approved environment](../../../../technical-environment.md#local-runtime-and-deployment) for the [Race and Session targets](nfr-requirements.md#race-and-session). The [individual decisions](../../../audit.md#race-and-session-individual-nfr-requirements-decisions) introduce no new dependency, service or deployment requirement. NFR Design remains a separate stage.

### Stack and rationale

| Concern | Decision for this area | Reason and verification boundary |
| --- | --- | --- |
| Local runtime · NFR-03 | Target Node.js 24.22.3 and npm 11.19.1. Retain Vite 8.3.8, Express 5.3.0 on loopback and tsx 4.23.15. | One laptop serves one active round. Record the actual environment with the measurements. A developer shell cannot verify the presentation device. |
| Simulation · NFR-01 | Keep Engine in plain TypeScript 7.0.2 with explicit game time, a reproducible seed and timed inputs. | The same logic can run in the browser and in the offline [balance experiment](nfr-requirements.md#balance-experiment). UI frames, speech and network timing have no authority over places. |
| Display · NFR-02 | Retain HTML5 Canvas for the track and original sprites, native DOM for controls, captions and results, and Chrome for the laptop check. | Preserve the creation interface, keyboard access and visible feedback. Measure foreground rendering separately from hidden-tab recovery and simulated race duration. |
| Session and Commentary · NFR-01, NFR-02 | Preserve the [approved methods](../../../inception/application-design/component-methods.md) and [call directions](../../../inception/application-design/unit-of-work-dependency.md#internal-handoffs). Session supplies the brief, ordered updates and Engine's completed record. | Use a controllable mock and fake speech for delayed, failed and stale work. The proposed 15-second live limit, terminal cheer representation and [other shared details](../functional-design/domain-entities.md#items-for-commentary-confirmation) await coordination. |
| Privacy and spending · NFR-04, NFR-05 | Keep the existing server-only provider boundary, in-memory data, bundled opponents, confirmed artwork reuse and browser speech. | No new race endpoint or browser credential. No paid calls in routine development, tests or simulation. Retain the [$20 budget and $5 reserve](../../../../technical-environment.md#openai-services-and-budget). One live highlight request may be in flight. The estimate allows up to two per race. |
| Verification · NFR-06 | Use Vitest 5.1.1 for pure rules and integration with mocks. Use Playwright Test 1.65.1 with local Chrome, followed by manual observation on the demo laptop. | Cover both creation paths, regression checks, stale callbacks and replay. Only the actual presentation window can establish visual fit there. Live voice and provider checks require separate rehearsal evidence. |

### PBT Compliance

**PBT-09 · Compliant for framework selection.** TypeScript is the only language with applicable race logic. Retain fast-check 4.11.0 as a development dependency under Vitest. The [manifest](../../../../package.json) and [lockfile](../../../../package-lock.json) agree. The [existing Pet suite](../../../../tests/unit/pet-service.test.ts) composes a domain generator for bounded unique habits with a Vitest assertion. The locked framework supports custom generators, automatic shrinking and replay by seed and path.

Carry the [testable properties](../functional-design/business-rules.md#testable-properties) into code planning. Record the engine seed independently from the fast-check seed and path. Fixed balance comparisons, generated properties, specific boundary cases and visual observation answer different questions.

Under [Partial enforcement](../../../aidlc-state.md#extension-configuration), PBT-02, PBT-03, PBT-07 and PBT-08 are N/A at this stage and enforced later. PBT-01, PBT-04, PBT-05, PBT-06 and PBT-10 are N/A at this stage and advisory. The Resiliency and Security Baselines remain disabled. NFR-04 still applies.

### Evidence limits

Repository inspection confirms the declared versions and current Pet test configuration. The [Vite mock mode](../../../../vite.config.ts) selects Pet mocks only. The [browser entry point](../../../../src/browser/main.ts) still has an empty confirmation callback. The [Playwright configuration](../../../../playwright.config.ts) uses local Chrome. No race adapter, benchmark, simulation result, device compatibility or end-to-end pass is established by these checks. The [creation verification history](../code/pet-creation-summary.md#pr-3-follow-up-verification) is separate.

---

## Technology record for pet creation

**Reconstructed on December 10, 2026** from the [approved environment](../../../../technical-environment.md), [manifest](../../../../package.json), [lockfile](../../../../package-lock.json), and PR #2. This records what shipped in the branch and where confirmation is pending.

| Area | Recorded decision or observed implementation |
| --- | --- |
| Local runtime | The approved environment targets Node.js 24.22.3 and bundled npm. The manifest requires Node.js 24 or later. The reviewer had Node.js 22.21.1 and npm 10.9.4, so review results identify that environment. |
| Browser and server | Use vanilla TypeScript, HTML5 Canvas, Vite, loopback Express, and plain browser controls. Commit the npm lockfile. |
| Tooling found in PR #2 | The manifest uses `tsx` to execute the local TypeScript server directly, including watch mode. The December 10 design review approved retaining it. The original PR's lockfile resolves `tsx` to 4.23.15. |
| Models | Use `gpt-6.1-terra` for pet interpretation, `gpt-image-2.6-flare` for generated sprites, and `gpt-transcribe` for recordings. Local mock paths support routine development without live calls. |
| Tests | Use Vitest, fast-check, and Playwright with local Chrome for the checked-in journeys. Browser-media review used synthetic audio. |

Windows compatibility can be corrected using the existing tools. The proposed amendment adds no dependency.

## Commentary and Audio

Keep Node 24, TypeScript, Vite, Chrome and local Express. Use the planned Responses model behind a server-only adapter, with configurable model ID for team-verified access. Validate latency and cost separately. Use browser speech with visible fallback and independent mocks. No new runtime packages, cloud hosting or paid voice service.
