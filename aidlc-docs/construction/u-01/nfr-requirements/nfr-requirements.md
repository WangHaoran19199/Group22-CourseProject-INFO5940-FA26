# U-01 non-functional requirements

## Race and Session

**December 15, 2026 · [Approved individually](../../plans/u-01-race-session-nfr-requirements-review-questions.md).** These targets reflect [individual decisions Q1–Q9](../../plans/u-01-nfr-requirements-plan.md#race-and-session) for US-06, US-07, US-11, US-13 and US-14. They extend the [approved quality requirements](../../../inception/requirements/requirements.md#quality-requirements-and-constraints) within U-01. Team approval and [Commentary coordination](../functional-design/domain-entities.md#items-for-commentary-confirmation) remain open.

**Evidence status.** No Race and Session measurements, simulations or gameplay tests have been run. All criteria and trial counts below describe later module verification. Whole-unit Build and Test remains separate.

### Demo laptop targets

Race and Session owns these checks in Chrome on the presentation laptop. Use one local player, two bundled rivals, a controlled mock for Commentary and fake speech. Record the device, Chrome version, refresh rate, viewport, zoom and revision. Label any substitute-device evidence separately.

| Scope | Target and planned observation |
| --- | --- |
| Q1 · NFR-02, NFR-03 | At 100% zoom require 1280 × 720 and 1366 × 768 CSS pixels. Also smoke-test the actual presentation window and record its dimensions. Check Ready through Results with a fresh drawing and a prepared pet, including reduced motion, keyboard focus and pointer controls. |
| Q1 · US-06, US-07 | Keep all three pets, original art, player marker, cues, controls and caption region visible at the largest lead and finish. With speech muted and captions covered for observation, a viewer can identify the player, a distraction, chase, queued cheer and actual boost. Muting alone keeps captions visible. |
| Q2 · NFR-02 | At 1280 × 720 run three full-speed foreground races with a delayed highlight and recap. Use no cheer, one unblocked cheer and one queued cheer. Measure each race from Go to the third finish. Aim for 60 fps. Require at least 95% of rendered frame intervals at or below 34 ms and no gap above 100 ms. Report each run's 95th percentile and maximum. |
| Q2 · US-07, US-11 | In every applicable trial allow at most 100 ms from input delivery to visible acknowledgment, including a queued press, and 100 ms from the first terminal update to the visible three-place ranking. Session publishes Engine's order synchronously. Neither speech nor the recap can delay it. |

### Reliability and isolation

- **Clock and results · Q3, NFR-01.** With the same racers, course, seed and timed inputs, require identical ordered facts, times and official places across frame schedules and mock latencies. Compare independently allocated race IDs separately. Test a five-second hidden tab outside the foreground benchmark. Game time continues. Process every intervening 20 ms step through the last finish. On return show the current race or Results, with no repeated effects, obsolete captions or stale speech.
- **Required waits · Q4, NFR-02.** In mocks, show progress immediately for opening preparation and recap. Name the operation, allow Back and show a longer-wait message at 5 seconds. Treat work still pending at 15 seconds of real elapsed request time as failed. Exclude countdown time. The live deadline and failure ownership require Commentary and API agreement. No automatic paid retry. A failed opening prevents Go. A failed recap preserves places and Race again. Name each current required failure and offer Restart.
- **Late work · US-09 through US-14.** Delay a highlight across two lead changes. Motion and Cheer remain responsive. Reject superseded facts, retired results, errors and speech callbacks, including after visibility recovery, mute, finish, Back, replay and restart. Clear race chatter on the first terminal update and request one recap. Keep captions and voice status available when speech is unavailable.
- **Repeated use · Q5, NFR-03.** Complete five cycles in one tab without reload, ten finishes total. In each cycle replay before the first recap returns, then deliver old text, audio callbacks and an error. Keep only the intended confirmed pair, opponents, course and sound preference across replay. Require a fresh race ID and seed, empty initial log, one available cheer and no duplicate timer or listener activity. Separately exercise Back during preparation, countdown and racing, then restart after required creation, preparation and recap failures. Verify fresh creation and example selection without access to old player data.
- **Cheer evidence · NFR-01, NFR-06.** Compare the UI, event log and mock Commentary inputs at the player's finish. No acceptance means unused. Acceptance without a linked boost start means the cheer was spent with no acceleration. A linked start establishes a boost even if it was cut short. An autonomous chase never counts. Include a late press just before crossing, one exactly at crossing and repeated attempts. Follow the [boundary example](../../plans/u-01-nfr-requirements-plan.md#cheer-evidence-at-the-players-finish).

### Balance experiment

**Q6–Q8 · NFR-01, NFR-06.** Run the pure engine without rendering, network requests or paid services. Keep the [initial tuning](../functional-design/business-rules.md#initial-playtest-values) provisional. Use the same 100 recorded seeds for each of 11 legal player habit sets. Each group fixes the seed, course, racer IDs, roster, traits and opponents Pepper and Hoot. Vary only the input across four races. Use no cheer, then one press at 2, 15 or 27 seconds from Go.

**Counting rule.** The primary sample contains 1,100 matched groups and 4,400 races. For each metric count a group at most once. A group may qualify for both. Report both counts and rates overall and per habit set, with 100 groups per set. Flag incomplete groups and rerun them before drawing conclusions.

| Metric | Count one group when | Provisional investigation trigger |
| --- | --- | --- |
| Better placement | At least one timed press yields a better official player place than no cheer. | Below 10% of 1,100 groups, fewer than 110. |
| Timing changes placement | At least two of the three timed presses yield different official player places. Exclude the no-cheer result from this comparison. | Below 5% of 1,100 groups, fewer than 55. |

Report placement gains and losses, wins gained or lost, finish-time differences and cheer outcomes by habit set. Distinguish full and interrupted boosts. Check for dominant habits or racer-ID bias. A trigger calls for investigation only. Expand to 500 seeds per habit set before proposing any parameter change. Keep ordinary replay random.

**Pacing uses races.** Measure Go to third crossing for all 4,400 primary races. Report the median, 95th percentile, longest race and share in 26–35 seconds. Investigate a median outside 28–33 seconds or fewer than 95% in the wider band. Never force a finish or a winner.

**Separate checks.** Where eligible, cheer 100 ms into the first active habit in a separate run and report the qualifying count. Keep these trials, example lineups, rotated equal-racer controls, repeatability checks and boundary cases outside both primary denominators.

### Data and evidence

- **NFR-04, NFR-05.** Keep credentials on the loopback server and player content in session memory. Check disclosures, validation, capture release, plain-text rendering, payloads, storage and logs. Exclude artwork, raw inputs, transcripts and secrets from Commentary requests. Clear player data on restart or exit. Reuse art on replay. Use mocks for routine checks. [Technology decisions](tech-stack-decisions.md) retain the approved budget and live-call limits.
- **Q9 · NFR-06.** Use synthetic fixtures. For failures keep the revision, fixture, engine seed, timed inputs, frame and mock delay schedules and first mismatching event or place. For a property failure include the fast-check seed, path and minimized case. Recreate the sequence locally. Keep player content, generated text and raw race logs out of diagnostics. No remote telemetry.
- **Verification record.** Separate targets, procedure, measured values and unverified items. The area owns engine, UI, Session and mock evidence. Check shared behavior with Commentary and Speech separately. Any later live rehearsal requires authorization. The following historical section predates the [creation amendments and follow-up](../code/pet-creation-summary.md#amendment-verification).

---

## Pet creation quality requirements

**Reconstructed on December 10, 2026** for US-01 through US-05. Targets follow the [approved requirements](../../../inception/requirements/requirements.md) and the [technical environment](../../../../technical-environment.md).

| Source | Expected outcome | Evidence or pending check |
| --- | --- | --- |
| NFR-03 · Local operation | Browser and loopback Express server run using the approved environment. A teammate can follow the setup and run commands. | Build passed on Node 22. The documented Windows start and Playwright launcher failed. Verify the corrected commands using the approved Node 24 setup where available. |
| NFR-04 · Privacy | The server owns the key. Explain each outgoing transfer before the player triggers it. Release microphone capture and keep player inputs and generated content out of logs. | Current code discloses interpretation and transcription. Image disclosure, delayed capture, and browser logging have confirmed gaps. |
| NFR-04 · Input validation | Validate supported uploads and sizes on the server and restrict model-proposed behavior. | Text and size checks, declared media types, and habit checks exist. Confirming actual media formats and final recording limits remains an open design item. |
| NFR-05 · Models and cost | Use the approved models, mocks in routine tests, and artwork reuse to limit repeated calls. Record live evidence and costs when the team runs them. | The area lead reports live drawing, text, and voice checks. Independent review used mocks. Demo-device checks, actual latency and cost, and team-account access remain unverified. |
| NFR-06 · Tests | Use examples and generated inputs for eligible creation rules. Exercise browser behavior, including failure and delayed responses. | The original suite has 40 unit tests and seven browser journeys. Focused browser probes cover defects absent from the suite. The amendment needs regression checks for the selected fixes. |

Keep the existing budget and target device assumptions. Record measured results when they exist.

## Commentary and Audio

Targets for US-08–10 and US-12, not measured results.

- NFR-01: zero obsolete claims across reversal, replay, visibility change and finish. Identical race input yields identical places with slow, failed or muted narration.
- NFR-02: routine captions on the triggering update. Preserve the 100 ms visible feedback targets for Cheer and ranking. Discard highlights over 3,000 ms old. Show longer-wait feedback at 5 s and fail required operations at 15 s. A failed recap keeps all places.
- NFR-02/03: one speaker and at most one pending highlight. Mute clears both immediately. Check readable captions and unavailable-voice status at 1280×720 and 1366×768. Verify playback on the demo laptop.
- NFR-04: only public racer and race facts. Exclude drawings, transcripts, raw descriptions and secrets. Render plain text and record operational metadata only.
- NFR-05: one opening batch, up to two optional live attempts (one in flight), one recap. No paid retries. Zero provider calls in mock mode. Retain the team’s $20 budget with $5 reserved.
- NFR-06: examples, generated timing cases, fake transport/speech and browser journeys. Verify 1,999/2,000 and 3,000/3,001 ms boundaries, cue evidence, required failures and cancellation. Report unrun live tests separately.
