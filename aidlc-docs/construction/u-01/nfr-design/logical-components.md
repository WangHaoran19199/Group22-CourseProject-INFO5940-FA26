# U-01 logical components

## Race and Session

**December 15, 2026 · [Approved individually](../../plans/u-01-race-session-nfr-design-review-questions.md).** The [individual choices](../../plans/u-01-nfr-design-plan.md#race-and-session) apply to the existing [U-01 call directions](../../../inception/application-design/unit-of-work-dependency.md#internal-handoffs). These responsibilities use the [approved local stack](../nfr-requirements/tech-stack-decisions.md#race-and-session). No new service, persistent store, message broker or dependency is proposed.

### Ownership and lifetimes

| Owner | Responsibility | Lifetime and boundary |
| --- | --- | --- |
| UI · application and creation | Mount through [SessionPort](../../../inception/application-design/component-methods.md#session). Dispatch intents, subscribe once and read the current screen. Keep drawing, capture, focus and browser history in the UI. | One active navigation owner. Suspend the editor through Results. Release capture on suspension. Restore on Back and destroy on full restart. |
| Pet | Interpret, edit and validate the current draft. Return a confirmed card with its matching sprite. Retain creation retry and artwork reuse rules. | One session. Only Session calls Pet. Reject superseded drafts and attempts. A new session needs a new Pet instance with its own identity. |
| Session | Own the confirmed pair, eligibility, phase, race identity, operation attempts and the current view. Pass a frozen RaceSetup and buffered TimedInput to Engine. | One active race. Session coordinates [retirement and recovery](nfr-design-patterns.md#q2--retire-a-race-once). Race cleanup leaves the current creation context isolated. |
| Engine | Advance game time, resolve sequential habits and the single cheer, and own the event log and official order. Return RaceUpdate deltas and the completed FinishRecord. | One race. No DOM, network, commentary clock or rendering dependency. Discard simulation state on retirement. |
| UI · race and results | Drive Session with elapsed time. Draw the RaceSnapshot on one race Canvas. Maintain a per-race event cursor and render DOM controls, captions and Results. | Stop animation at the third crossing. Keep the active Results view subscribed for the recap. Forget visual state on retirement. |
| Commentary and Speech | Commentary receives permitted facts and owns text, freshness and its Speech calls. Speech owns playback and cancellation. | Use the same methods with mocks. Only current captions and status reach Session through CommentaryView. No narration component can write ranking or motion. |
| API | Pet and Commentary use the loopback API for their respective provider operations. Keep validation and credentials server-side. | No Session-to-provider calls. No race endpoint. Reuse the confirmed art and bundled opponents. |

**Integration gap.** The [entry point](../../../../src/browser/main.ts) has an empty confirmation callback. The [creation view](../../../../src/browser/ui/pet-creation-view.ts) currently calls Pet and handles navigation directly. Adapt its commands and reads through Session. Prevent the creation hash handler from rewriting a race route. Keep the drawing pad separate from the race Canvas. The [Pet service](../../../../src/browser/pet/pet-service.ts) can edit a card without advancing the draft revision. Check the current confirmed edits as well as identity and revision.

### Full restart

For Restart, Make another pet or exit, retire the session first. Each owner clears its own resources even if a request cannot be canceled. Running cleanup twice is harmless.

1. **Session** invalidates all session, race, draft and operation identities. Retire any race once. Reject every old response, error and completion, including ones arriving after a new pet has the same name.
2. **UI** removes listeners, subscriptions and old view references. Release pointer capture and stop all microphone tracks, including late grants. Clear [pad strokes and undo history](../../../../src/browser/pet/drawing-pad.ts), recording buffers, form inputs, transcripts, hidden cards, thumbnails, image references, errors, race Canvas and focus targets. Remove the old subtree.
3. **Pet and Session** reset Pet, discard the draft, prior artwork, confirmed pair, selected example, cached edits and all race data. Drop references to the old service. Pet reset alone cannot rotate its fixed session identity.
4. **Commentary and Speech** discard pending requests, captions, recap, queued lines and playback. Reject callbacks from the retired session. Reset the new session's sound preference to its initial default. Back and replay retain that preference within the same session.
5. **Application** exposes a fresh start with a new session ID and fresh owners on restart. Leave only bundled assets and application configuration reusable. Old history entries carry no player content and cannot restore stale views. Exit starts nothing.

### Commentary boundary

Use explicit field selection at every level. The [contract proposals](../functional-design/domain-entities.md#shared-contracts) and [synthetic exchange](../functional-design/domain-entities.md#mock-exchange) guide independent mock development. Preserve the same ordered engine facts across UI and Commentary.

| Call | Permitted information and behavior |
| --- | --- |
| `prepare` | RaceBrief with public race and racer IDs, player marker, display names, validated habits, landmarks and possible cues. One opening and routine batch before countdown. |
| `observe` | RaceUpdate with the current standings, game time, visible effects, cheer status and ordered new facts with race ID, sequence, actors, time and applicable details. Return immediately. Deduplicate by race and sequence. A terminal update cannot launch another highlight. |
| `finish` | FinishRecord with the official places, names, crossing times, tie flags and complete ordered race facts. An accepted cheer without a linked boost may be acknowledged but cannot be credited with acceleration. |
| `clearRace`, `setSound`, `read`, `subscribe` | Clear retired work, apply sound preference and expose current output. Muting cancels audio and retains current captions. Unmuting uses the next eligible line. Keep captions and sound status if no voice is available. |

Never transmit source media, raw text, transcript, image keys, seed, session identity or credentials. Verify nested fields using synthetic private values. Allow at most one live highlight request in flight and one waiting highlight for speech. The estimate allows up to two live highlights per race. The [outstanding decisions](../functional-design/domain-entities.md#items-for-commentary-confirmation) include field names, terminal cheer representation, timing precision, freshness, optional failures, live timeout ownership, speech cutoffs, cleanup and fixture agreement. No shared approval is implied.

### Module verification

These checks are planned for later implementation. Use the [approved measurement procedures](../nfr-requirements/nfr-requirements.md#demo-laptop-targets) and [offline comparison](nfr-design-patterns.md#q5--process-one-matched-group-at-a-time).

| Scope | Planned evidence |
| --- | --- |
| US-06, US-07 · isolation | In Playwright exercise a new drawing and a prepared pet. During preparation, countdown, racing and Results attempt keyboard, pointer, synthetic creation actions and late capture completion. Require no change to hidden edits, phase or race. Also dispatch a stale action after Back. One Back restores Ready without accepting that action. Check one active listener set, normal editing, Undo, retries and reconfirmation. |
| US-06, US-07, US-11 · demo | Use Chrome at 100% on the demo laptop at 1280 × 720 and 1366 × 768, plus the presentation-window smoke check. Check reduced motion and muted visual recognition. At 1280 × 720 run three full-speed races with delayed narration, covering no cheer, an unblocked press and a queued press. Target 60 fps, at least 95% of intervals at or below 34 ms, no gap above 100 ms, and each applicable visible acknowledgment and ranking within 100 ms. Measure acknowledgment from input delivery and visible places from the terminal update. Report the 95th percentile and maximum frame interval for each run. |
| US-11, US-13, US-14 · isolation across time | Compare identical seeded runs across delayed frames and mock latency. Include a five-second hidden interval, two lead changes during a highlight, a late recap and stale speech. Run five replay cycles for ten finishes without reload. Check one recap per finish, no listener growth, clean replay and restart after creation, opening and recap failures. After restart inspect retained references, blank controls, storage and history. |
| NFR-06 · reproducibility | Use Vitest examples, fast-check and the same engine for the sequential comparison. Include exact ties, zero through two sequential habits, repeated presses, acceptance just before the player's finish, a press at the crossing and a clipped boost. Generate legal domain inputs and check lossless round-trips where applicable. Keep both the engine seed and the fast-check seed, path and shrunk case. Preserve synthetic reproduction details per the [evidence rules](../nfr-requirements/nfr-requirements.md#data-and-evidence). Distinguish module results from whole-unit Build and Test. |

The historical creation record below describes an earlier revision. The current entry point has no card log. See the [creation verification record](../code/pet-creation-summary.md#amendment-verification).

---

## Pet creation component responsibilities

**Reconstructed on December 10, 2026** from the PR #2 implementation and [approved component methods](../../../inception/application-design/component-methods.md).

| Component | Responsibility and boundary |
| --- | --- |
| Browser view and drawing pad | Own the on-screen workflow, in-memory inputs, recording controls, preview, and transfer notices. Export a cropped PNG and send only selected inputs. |
| Voice recorder | Own microphone permission, capture, release, and conversion of the audio to a transport format. |
| Pet service | Own current draft, request revision, card edits, confirmation, and artwork selection. Publish a confirmed card and sprite together. |
| Browser transport and Express routes | Carry the three pet operations between browser and loopback server. Check incoming payloads and normalize model-proposed card data. |
| Provider adapter | Own the server key, provider requests, timeouts, parsing, and usage-only logs. The mock provides fixed responses. |
| Browser entry point | Mount creation and receive the confirmed pet. PR #2 currently logs the card here. The proposed amendment removes that content from the console. |

The amendment can use these boundaries without changing the public pet contract.

## Commentary and Audio

- Session retains control of start, ranking, replay and restart. The commentary adapter consumes snapshots and events through the existing port. It cannot change movement or standings.
- A browser scheduler tracks the active race, seen events, leader continuity, request budget and current caption. A speech adapter handles cancellation, unavailable voices and playback errors. Late callbacks must match the active utterance.
- A shared validator checks small, typed payloads and allowable phrase choices. Express accepts only the race facts required for the operation. The server keeps credentials and model configuration private. Exclude artwork, recordings, transcripts and free-form descriptions. Log only operation, duration and status. Render captions as plain text.
- Reuse the local server and browser. Inject simulated responses and a fake speaker for offline tests. No new hosting or persistent storage. Use one preparation call, up to two highlights and one recap per race.
