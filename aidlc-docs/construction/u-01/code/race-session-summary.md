# U-01 Race and Session code summary

**December 15, 2026 · [Corrected code and module verification approved individually](../../plans/u-01-race-session-code-review-questions.md#question-2).** The [approved plan](../../plans/u-01-code-generation-plan.md#race-and-session) maps the affected files and stories. Mock results cover only this area.

**Delivery update · December 15, 2026.** The evidence below describes the local review before publication. The [subsequent pull request](../../../audit.md#race-and-session-pull-request-opened) closed the remote CI evidence gap. [GitHub Actions](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/actions/runs/49488898281) passed type checking and Vitest on `9af45ad`. The [pre-commit checks](../../../audit.md#race-and-session-pre-commit-verification) include the build and 28 Chrome tests. See [PR #4](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/4) for team review. Whole-unit Build and Test remains pending.

## Business logic

N01–N05 separate validated setup and artwork from fixed-step movement. Every racer uses the same pace function, keyed by racer, seed and interval. Finishers freeze at their fractional crossing. A separate seeded order resolves exact ties. Each update contains new events only. A record becomes available after the third crossing. The linked cheer events distinguish an unused charge, acceptance without acceleration and a full or clipped boost.

The initial checkout passed type checking, build and 52 Vitest tests. Chrome passed 11 of 16 Pet cases. The five failures involved progress, a pending example, two retry paths and Undo. After implementation of the engine, 14 focused Vitest checks passed with fast-check seed 594022. Fixed cases cover the original artwork, substitutions, action ordering, late input and exact ties. Generated checks vary frame partitions and compare with a constant-speed crossing oracle.

## Mock API boundary

N06 implements the [Commentary handoff](../functional-design/domain-entities.md#shared-contracts) locally. The [19-event example](../functional-design/domain-entities.md#mock-exchange) supplies test inputs. In demo-1 event 4 accepts a queued cheer at 9,500 ms. Event 6 is a chase and cannot establish a cheer boost. A subsequent linked boost start can. Session sends an allowlisted brief, new ordered deltas and the final engine record. Names, race ID, game time and positions are public. Input media, keys, transcripts, seed and session ID stay out.

All three focused checks passed. Voice status and cancellation use timers only. Field names, precision, terminal cheer evidence, fixture agreement, live timing, failures, freshness, speech and cleanup remain [open](../functional-design/domain-entities.md#items-for-commentary-confirmation). No provider integration was tested.

## Session and storage

N07 owns the current pair and round in memory. Cancel attempts before disposal. Back preserves the editor with a renewed activation. Replay keeps the pair and resets the race. Restart closes this Session and the browser must mount fresh owners. Eight focused checks passed including the stateful model. No persistent repository, migrations or database operations exist. Browser storage and navigation checks follow separately.

## Frontend

M01–M04 and N08–N11 keep one navigation owner. The editor retains the pad while the race view drives elapsed time and paints original art. The player occupies the center lane. A stationary overview supports reduced motion. Native buttons accept keyboard and pointer input. Ordered places appear before recap completion. The first controlled-clock Chrome smoke reached replay countdown. Eight focused geometry, Canvas and pad checks passed at seed 594022. These checks cannot establish physical display timing.

## Offline balance

Ran the same Engine serially using `npm exec --offline -- tsx tests/balance/race-balance.ts --seeds 100`, then 500 for investigation. The second sample includes seeds 1–100. Do not add the two samples. For each player set against Pepper and Hoot, each seed contributes one group (none, 2 s, 15 s, 27 s). Better and Timing are group counts per 100 or 500 for each row, per 1,100 or 5,500 overall. Better compares the best timed place with none. Timing compares only timed places. Each group contributes four places, one unused cheer, and three paired comparisons for place changes, win changes and mean player time difference (timed minus none). Starts count player habits. Queued is a subset of accepted presses. Ties count races.

### Seeds 1–100

1100 groups, 4400 primary races. Better placement occurred in 232 groups (21.09%). Timing changed placement in 8 groups (0.73%). The third finisher arrived at median 31.393 s, p95 32.331 s and maximum 33.189 s. 4400 races were within 26–35 s.

| Habits | Better | Timing | Places 1/2/3 | Gains/losses | Wins gained/lost | Mean Δ ms | Starts/missed chase | Queued | Full/clipped/no boost | Ties |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| none | 0 | 0 | 400/0/0 | 0/0 | 0/0 | -600.1 | 0/0 | 0 | 300/0/0 | 0 |
| snack-stop | 82 | 3 | 211/118/71 | 242/0 | 179/0 | -598.0 | 400/0 | 0 | 300/0/0 | 0 |
| chase-burst | 0 | 0 | 400/0/0 | 0/0 | 0/0 | -343.8 | 246/154 | 3 | 256/44/0 | 0 |
| post-scratch | 72 | 1 | 272/90/38 | 216/0 | 172/0 | -597.9 | 400/0 | 0 | 300/0/0 | 0 |
| nap-slowdown | 47 | 1 | 323/59/18 | 139/0 | 127/0 | -597.9 | 400/0 | 0 | 300/0/0 | 0 |
| snack-stop+chase-burst | 9 | 0 | 391/9/0 | 27/0 | 27/0 | -598.7 | 800/0 | 0 | 300/0/0 | 0 |
| snack-stop+post-scratch | 0 | 0 | 0/0/400 | 0/0 | 0/0 | -598.0 | 800/0 | 0 | 300/0/0 | 0 |
| snack-stop+nap-slowdown | 3 | 1 | 0/7/393 | 7/0 | 0/0 | -597.7 | 800/0 | 0 | 300/0/0 | 0 |
| chase-burst+post-scratch | 4 | 0 | 396/4/0 | 12/0 | 12/0 | -595.6 | 799/1 | 0 | 300/0/0 | 0 |
| chase-burst+nap-slowdown | 0 | 0 | 400/0/0 | 0/0 | 0/0 | -262.5 | 532/268 | 8 | 298/2/0 | 0 |
| post-scratch+nap-slowdown | 15 | 2 | 3/38/359 | 41/0 | 3/0 | -597.8 | 800/0 | 0 | 300/0/0 | 0 |
| Total | 232 | 8 | 2796/325/1279 | 684/0 | 520/0 | -544.4 | 5977/423 | 11 | 3254/46/0 | 0 |

Separately, 980 of 980 eligible presses at +100 ms queued. The 11 repeated inputs matched. Completed 300 example runs and 600 identifier rotations. Equal-habit control wins for p/you/h were 31/37/32.

### Seeds 1–500

5500 groups, 22000 primary races. Better placement occurred in 1229 groups (22.35%). Timing changed placement in 53 groups (0.96%). The third finisher arrived at median 31.386 s, p95 32.342 s and maximum 33.389 s. 22000 races were within 26–35 s.

| Habits | Better | Timing | Places 1/2/3 | Gains/losses | Wins gained/lost | Mean Δ ms | Starts/missed chase | Queued | Full/clipped/no boost | Ties |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| none | 3 | 0 | 1997/3/0 | 9/0 | 9/0 | -599.9 | 0/0 | 0 | 1500/0/0 | 0 |
| snack-stop | 408 | 19 | 958/585/457 | 1209/0 | 850/0 | -600.8 | 2000/0 | 0 | 1500/0/0 | 0 |
| chase-burst | 0 | 0 | 2000/0/0 | 0/0 | 0/0 | -334.1 | 1254/746 | 16 | 1271/229/0 | 0 |
| post-scratch | 366 | 10 | 1310/427/263 | 1093/0 | 890/0 | -600.2 | 2000/0 | 0 | 1500/0/0 | 0 |
| nap-slowdown | 270 | 7 | 1590/298/112 | 803/0 | 718/0 | -600.1 | 2000/0 | 0 | 1500/0/0 | 0 |
| snack-stop+chase-burst | 45 | 0 | 1955/42/3 | 135/0 | 135/0 | -599.8 | 4000/0 | 0 | 1500/0/0 | 0 |
| snack-stop+post-scratch | 11 | 2 | 0/29/1971 | 29/0 | 0/0 | -600.8 | 4000/0 | 0 | 1500/0/0 | 0 |
| snack-stop+nap-slowdown | 28 | 4 | 3/75/1922 | 78/0 | 3/0 | -600.7 | 4000/0 | 0 | 1500/0/0 | 0 |
| chase-burst+post-scratch | 14 | 0 | 1986/14/0 | 42/0 | 42/0 | -593.0 | 3991/9 | 0 | 1500/0/0 | 0 |
| chase-burst+nap-slowdown | 2 | 0 | 1998/2/0 | 6/0 | 6/0 | -215.7 | 2749/1251 | 32 | 1490/10/0 | 0 |
| post-scratch+nap-slowdown | 82 | 11 | 13/224/1763 | 232/0 | 13/0 | -600.3 | 4000/0 | 0 | 1500/0/0 | 0 |
| Total | 1229 | 53 | 13810/1699/6491 | 3636/0 | 2666/0 | -540.5 | 29994/2006 | 48 | 16261/239/0 | 0 |

Separately, 4910 of 4910 eligible presses at +100 ms queued. The 11 repeated inputs matched. Completed 1500 example runs and 3000 identifier rotations. Equal-habit control wins for p/you/h were 156/168/176.

### Interpretation

**Open observation · December 17, 2026.** Changing Cheer timing affected placement in only 53 of 5,500 matched groups (0.96%), below the 5% investigation threshold. This limits how much the player can influence placement by choosing when to cheer. Group 22 accepted the build and left this [balance question open](../../build-and-test/build-and-test-summary.md#open-gameplay-limitation). No tuning was applied.

The initial improvement count exceeded 110. Timing was below 55 and remained below 5% in the expanded sample. With a fixed-duration multiplier, an early free boost and a later free boost typically save similar time. A reproducible timing-sensitive case is snack-stop, seed 22, with places 2/2/1/2. The two-stop combination lost ground persistently. No habits won 1,997 of 2,000 races against these particular opponents. In a separate 100-seed recheck of the three example pets without cheering, Biscuit won 91, 92 and 96 times in three ID rotations. The winners' IDs were distributed 104/95/101. This points to a lineup and habit effect. It does not establish general fairness.

All pacing samples met the investigation targets. Keep gameplay parameters provisional and the approved values unchanged. Review timing and habit balance before tuning. The separate controls and reruns do not contribute to either denominator.

## Module verification

Revision c9283fc plus local changes. Used npm 11.12.1 with Node 26.0.0, also checked Node 24.21.0. Neither is the exact Node 24.22.3 and npm 11.19.1 combination. The clean npm ci baseline and the completed module used the same lockfile. No live provider, remote CI or real speech.

| Check | Actual observation |
| --- | --- |
| Type checking, fixed seed 594022 and build | Passed on both Node versions. Vitest 86/86 across 14 files. Local build in dist. |
| Chrome with local mock server | 28/28 passed in 33.8 s including all 16 original journeys, drawn and prepared racers, sequential cheer, ten finishes without reload, retired attempts, Back, hidden recovery and restart. Visibility events and long waits used controlled browser time. |
| Pet regression work | Waited for active controls and drawing coordinates after animation. Injected failures into the loaded Vite module. Preserved pixel and retry assertions. |
| Loopback production build | Forced PET_PROVIDER=mock, confirmed startup mode. Biscuit completed with three rows while recap was pending. Race again reached countdown. |
| Working tree | git diff --check passed. No commit, publication or deployment. |

This evidence belongs to the area. The full U-01 Build and Test stage and cross-team review remain open.

## Demo playability

Local MacBook Air M4, macOS 27.2, Google Chrome 159.0.8154.59. Viewport scale 1. Observed roughly 60 Hz via animation callbacks. The OS panel rate and the actual demo projection are unconfirmed. Used the mock loopback build and Playwright-driven keyboard and pointer play with direct screenshot inspection. A separate human playtest remains open.

At 1280 × 720 and 1366 × 768 the track, markers, lanes and controls fit. With captions covered and sound muted the snack prop, chase streaks plus waiting status and active cheer ring were distinguishable. Inspected the checkered line, all three racers and ordered results. Replay returned to preparation. Back returned Biscuit to Ready. In a headed window without viewport emulation (1280 × 650, device scale 2), a drawn cat remained recognizable through the stable reduced-motion overview. Muting retained the snack caption. Restart cleared the editor and confirmed image. These visual checks used a controlled clock to inspect phases.

### Full-speed observations

The [targets](../nfr-requirements/nfr-requirements.md#demo-laptop-targets) require at least 95% of frame intervals at or below 34 ms, no gap over 100 ms and visible responses within 100 ms. Timed runs used a real foreground Chrome clock at 1280 × 720 and the mock with 1,200 ms highlight and 1,600 ms recap delays. No visibility interruptions were observed. Each series used normal fresh race seeds.

The first trace recorded p95/max intervals of 17.7/333.2, 17.6/17.8 and 17.6/34.3 ms with 1,766/1,785, 1,875/1,875 and 1,874/1,875 within 34 ms. The first maximum missed target. The initial capture exhausted its frame budget before Results. Discarded a stale input mark from the previous replay. Cleared marks per race and reused a bounded set of scenery paths. The long gap did not recur in the second series. Its cause is unconfirmed.

| Repeat trial | Time to third place | FPS | Intervals ≤34 ms | P95 / max ms | Cheer evidence | Results paint / second frame ms |
| --- | --- | --- | --- | --- | --- | --- |
| No cheer | 31.537 s | 60.00 | 1,893/1,893 | 17.4 / 17.8 | N/A | 6.1 / 33.2 |
| Free press | 30.984 s | 60.00 | 1,861/1,861 | 17.6 / 17.8 | Sent visible at 13.6 ms | 3.3 / 33.4 |
| Queued press | 31.302 s | 59.97 | 1,879/1,879 | 17.5 / 33.2 | Queued visible at 52.6 ms | 2.2 / 33.1 |

Counted requestAnimationFrame intervals during Racing through the first Results frame. Timed cheer from the input mark to a captured visible acknowledgment. The first queued sample at 2.2 ms still showed an available cheer. Paint and second-frame timing after the terminal mark are proxies for visible ranking, so a separate screen capture check follows.

Additional full-speed screencasts captured the track at the terminal transition but did not establish the first frame containing all three result rows. A controlled-clock attempt had no comparable wall timestamp. Two additional instrumented probes timed out, one while waiting for the initial button and one at the finish, where the final DOM nevertheless contained all three places. No success is credited to those probes. Screenshot inspection and Playwright establish that the ranking is shown while the recap is pending. The exact first visible ranking target of 100 ms remains unverified. Physical projection and real voice checks remain open.

### Supplemental result captures

Three separate controlled-clock Chrome probes measured wall time from just before advancing across the finish until a screenshot was returned. All three images showed all three places with the recap pending. Observed 65 ms without a cheer, 29 ms after a free press and 34 ms after a queued press. These are upper bounds for the controlled transition, separate from the live foreground runs. The final Playwright regression after the rendering and timing-mark changes passed 28/28 in 34.4 seconds.

### Cheer at a habit boundary

**December 15, 2026 · Individual review A.** [NFR-01](../nfr-requirements/nfr-requirements.md#race-and-session) and [clock rule 3](../functional-design/business-rules.md#clock-ordering-and-official-places) require the same ordered events with acceptance before starts at the same instant. At engine seed 1 with snack-stop and chase-burst, compare one call at 9,220 ms including the press with a frame at 9,220 ms followed by the same call. Before correction the frame published snack first. This reversed the two facts, changed the caption and broke sequence equivalence despite identical rankings.

- [Engine](../../../../src/browser/engine/race-engine.ts) keeps effect starts open for all three racers while a same-time cheer can still arrive. Finishes, passes and effect closures keep their priority. Acceptance resolves the starts immediately. With no press, the next movement step resolves them before moving, stamped at the original boundary. This can defer the visible start by one simulation step. Published events are never rewritten.
- [Mock regression](../../../../tests/unit/commentary-contract.test.ts) checks both schedules through public deltas, the snapshot, caption and full finish record. Both now deliver queued acceptance 1 then snack 2 at 9,220 ms. The snack caption references 2. Cheer still waits through the eligible chase.
- [Generated boundaries and rival example](../../../../tests/unit/race-properties.test.ts) compare repeated calls, concatenated facts, same-time precedence, snapshots and records across 60 generated setups. The pre-fix property shrank to seed 0 with three racers named Pip and only p equipped with snack-stop at 8,760 ms. The unqueued player cheer must precede the rival start. Reproduce with fast-check seed 594022 and path `0:0:1:1:1:1` on the habit-boundary property. Both fixed examples failed before the correction.

**Correction verification on local c9283fc plus working changes, Node 26.0.0.** The focused four files passed 27/27. The minimized fast-check path passed separately. Eight additional schedule comparisons passed for no cheer and presses one millisecond before, on and after snack start (9,220 ms) and the transition into chase (10,620 ms). Type checking, all 89 Vitest tests in 14 files with seed 594022 and the local build passed.

Chrome first passed 26/28. The late-recap journey returned to the start screen during initial preparation and the wings clarification timed out at the next description action. Both failures preceded simulation. With no code changes the two cases passed 5/5 and 3/3 in isolation, then the full mock suite passed 28/28 in 30.2 s. The cause of the initial interruptions remains unconfirmed.

Both offline samples were repeated. All 11 habit rows and totals matched the published tables at 100 and 500 seeds. The expanded comparison still had 1,229 better placements and 53 timing changes in 5,500 groups. No tuning or contract changes. Keep the [balance findings](#interpretation), [demo limitations](#demo-playability), outstanding Commentary decisions and remote CI checks open. The earlier performance observations were not repeated for this correction.

## Review inventory and PBT Compliance

The [affected-file manifest](../../plans/u-01-code-generation-plan.md#affected-files) lists the 23 additions and nine edits. N01–N11 and M01–M04 implement gameplay and integration. N12–N22 and M05–M07 supply test infrastructure, browser verification and offline experiments. N23 defines the local CI workflow. M08 and M09 update startup and coordination guidance. Local output is dist/index.html and bundled assets. No shared type or server edits.

| Partial PBT rule | Assessment for generation |
| --- | --- |
| PBT-01 | N/A for generation. Design properties are mapped in the [plan](../../plans/u-01-code-generation-plan.md#pbt-compliance). |
| PBT-02 | Compliant. Generated public record, update and brief round trips, nested filtering and explicit lossy display checks. |
| PBT-03 | Compliant. Generated movement, timing, ordered facts, exclusion, reset, roster and geometry properties plus examples. |
| PBT-04 | Compliant, advisory. Repeated advance, press, observer, cleanup and Start examples and generated sequences. |
| PBT-05 | Compliant, advisory. Independent crossing and aggregate oracles. |
| PBT-06 | Compliant, advisory. Generated Session commands checked against a lifecycle model after each operation. |
| PBT-07 | Compliant. Shared bounded generators for racers, habit sets, input times and partitions, with legal lifecycle commands. |
| PBT-08 | Compliant for generation. Standard shrinking, seed and path replay instructions and an all-suite CI definition. Local fixed-seed runs passed. [PR CI](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/actions/runs/49488898281) passed after individual review. |
| PBT-09 | N/A for generation. Framework already selected in NFR Requirements. |
| PBT-10 | Compliant, advisory. Named examples, fixed boundaries, generated invariants and Chrome journeys. |

The [individual review decision](../../../audit.md#race-and-session-individual-code-review-approval) closes the [event-order correction](#cheer-at-a-habit-boundary) with the documented limitations. Keep gameplay parameters unchanged. Carry forward the [balance findings](#interpretation), [performance and presentation limitations](#demo-playability), initial browser interruptions and [Commentary coordination](../functional-design/domain-entities.md#items-for-commentary-confirmation). Team approval remains separate. Whole-unit Build and Test waits for all U-01 areas.
