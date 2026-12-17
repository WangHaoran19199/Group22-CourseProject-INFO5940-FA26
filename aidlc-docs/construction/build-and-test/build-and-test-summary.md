# Draw & Dash · Build and Test

**December 17, 2026 · main at `b0766bc` · Accepted by Group 22**

Group 22 [approved Build and Test](../plans/build-and-test-review-questions.md#question-1) after testing on the presentation device. Construction is complete for U-01 and all 14 stories. The workflow ends here. Operations is permanently skipped. [Cheer timing](#open-gameplay-limitation) remains an open gameplay observation.

## Implementation review

| Lead area | Stories | Delivery |
| --- | --- | --- |
| [Pet creation and review](../u-01/code/pet-creation-summary.md) | US-01–05 | PR #3 through #2, merged at `c9283fc`. Includes Undo and step-specific retries. |
| [Race and Session](../u-01/code/race-session-summary.md) | US-06, 07, 11, 13, 14 | PR #4 at `2b9d536`. The previously deferred Ready handoff now reaches racing, ranking and replay. |
| [Commentary and Audio](../u-01/code/commentary-summary.md) | US-08–10, 12 | [Question 3, B](../plans/pr5-follow-up-code-review-questions.md#question-3) accepted the recap fix. PR #5 merged `8632019` into `main` at `b0766bc`. |

The [story map](../../inception/application-design/unit-of-work-story-map.md) assigns all 14 stories once. The [requirements](../../inception/requirements/requirements.md), [creation addendum](../../inception/requirements/pr3-follow-up-requirements.md) and [acceptance criteria](../../inception/user-stories/stories.md) remain unchanged. Infrastructure Design stays skipped for the local runtime.

## Verification on the merge

| Check | Evidence and limits |
| --- | --- |
| [Build](build-instructions.md) | Windows, Node 24.22.3, npm 10.9.4, existing dependencies. npm reported no dependency problems. Type checking passed. Production build passed in about 0.84 s, producing HTML, CSS and JavaScript in `dist/`. |
| [Vitest and fast-check](unit-test-instructions.md) | **138/138 passed** in 18 files, 4.14 s with threads, seed 594022. The default process pool hit `spawn EPERM` before execution. A separate replay of the minimized habit-boundary property passed. Coverage percentage was not measured. |
| [HTTP integration](integration-test-instructions.md) | **15/15 passed** with a temporary loopback Express instance serving the built assets. Three static resources, all six mock operations, four invalid requests, one oversized commentary body and one unknown route returned expected results. |
| Playwright | 32 cases discovered. Local launch returned `spawn EPERM` before execution. The team reported that both [PR #5 jobs](https://github.com/WangHaoran19199/Group22-CourseProject-INFO5940-FA26/pull/5/checks) passed and informed the merge. Git confirms identical trees for the branch tip and merge. No independent hosted log review or local 32-case pass claimed. |
| Built browser game | Two muted mock rounds in the in-app browser at 1280×720. Biscuit reached Ready and finished first in both. Third finishes were 31.060 and 31.453 s. Immediate Cheer disabled the button. Replay kept Biscuit and renewed Cheer. At 9.36 s the second race showed both snack and queued Cheer. Both recaps reflected the winner and boost. Restart returned to Start. Server logs showed one preparation, two highlights and one recap per race. |

The local tsx transform could not spawn its helper. The HTTP, browser and balance checks used Node 24’s TypeScript transform with in-memory relative import resolution and unchanged project modules. The browser used the built client and `createApp` with mock providers. These checks did not verify the standard `npm start` launcher or the presentation setup.

## Offline pacing and balance

| Seeds | Races within 26–35 s | Median / p95 / maximum (s) | Better place with Cheer | Place varies by press time |
| --- | --- | --- | --- | --- |
| 1–100 | 4,400/4,400 | 31.393 / 32.331 / 33.189 | 232/1,100 (21.09%) | 8/1,100 (0.73%) |
| 1–500 | 22,000/22,000 | 31.386 / 32.342 / 33.389 | 1,229/5,500 (22.35%) | 53/5,500 (0.96%) |

The larger sample includes the first. Both reproduce the [earlier finding](../u-01/code/race-session-summary.md#interpretation).

### Open gameplay limitation

**Changing Cheer timing affected placement in only 53 of 5,500 matched groups (0.96%), below the 5% investigation threshold.** The choice of when to cheer may give players little control over their final place.

Each group held the race setup and seed fixed. The timing comparison counted a group once if pressing at 2, 15 or 27 seconds produced different finishing places. Separately, at least one press improved on **no Cheer** in 1,229 groups (22.35%). The experiment covers those three timings against Pepper and Hoot. It does not measure every possible press time or changes to finish time within the same place.

**Status remains open for future balance review.** Group 22 accepted the current behavior. The [5% threshold](../u-01/nfr-requirements/nfr-requirements.md#balance-experiment) triggers investigation. FR-04 and US-07 still require one usable Cheer per race. No gameplay values or acceptance criteria changed.

## Presentation rehearsal and final decision

Group 22 reported that all checks it ran on the presentation device passed without noticeable issues, including real OpenAI access, granting microphone permission, frame rate and overall performance. See the [team report](../plans/build-and-test-review-questions.md#rehearsal-evidence) for the scope of the observations.

- [x] Record the team's presentation-device and live integration results.
- [x] Document evidence limits. The team supplied no per-scenario timings, frame traces, individual audio results or cost figures. The earlier 333.2 ms frame gap remains unexplained. Exact frame and 100 ms response targets remain unverified by measurement.
- [x] Record answer B accepting the results with limitations. Close Construction at Build and Test without entering Operations.

## PBT compliance

| Rule | Build and Test assessment |
| --- | --- |
| PBT-08 | Compliant. The full seeded suite ran with standard shrinking, a minimized case replayed, and the PR quality job uses the same fixed seed. |
| PBT-02, PBT-03, PBT-07, PBT-09 | N/A as new checks at this stage. Existing round trips, invariants and bounded generators ran in Vitest with fast-check. Framework selection belongs to NFR Requirements. |
| PBT-01, PBT-04, PBT-05, PBT-06, PBT-10 | N/A as blocking checks under Partial enforcement. Advisory design and generation rules. |

Security and Resiliency baselines are disabled. The team's privacy and input checks under NFR-04 still apply.
