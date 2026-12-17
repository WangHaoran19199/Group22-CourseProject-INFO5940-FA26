# U-01 domain entities

## Race and Session

**December 15, 2026 · [Individual Functional Design approval](../../plans/u-01-race-session-functional-design-review-questions.md).** Based on the [individual selections](../../plans/u-01-functional-design-plan.md#race-and-session). Group 22 approval and Commentary coordination remain open. Gameplay values are provisional. The earlier [pet creation record](#pet-creation-data) follows this design.

### Shared contracts

**For the Commentary developer.** Start with `prepare(brief)`, then consume `observe(update)` without blocking play. On the first terminal update, accept its facts without starting another highlight. Session calls `finish(record)` exactly once for the recap. The [mock exchange](#mock-exchange) gives one example of each payload. The [approved methods](../../../inception/application-design/component-methods.md) define ownership. Field spellings, timing conventions and examples here are proposed for coordination.

| Contract | Owner and proposed fields |
| --- | --- |
| ConfirmedPet | Existing [Pet type](../../../../src/shared/pet.ts). Session retains `sessionId`, `revision`, `card` and `sprite`. The matching artwork includes origin, image data and source key. Retain the accepted example identity separately when needed. |
| RaceSetup | Session to Engine. Fresh `raceId`, `playerId`, three racers with distinct `id`, display `name` and validated `habits`, fixed `course` and in-memory `seed`. Keep sprite and visual motion in the presentation data keyed by ID. |
| RaceBrief | Session to Commentary. Same race, player, roster, course landmarks and `possibleEvents`. A possible cue is not evidence it occurred. Omit the seed, session ID, player media, transcript, free-form creation text and image keys. |
| TimedInput | Session to Engine. Active `raceId`, `racerId` equal to the player, `kind` of `cheer`, and `atMs` from the game clock. Only the engine can accept it. |
| RaceSnapshot | Engine. `raceId`, `timeMs`, `phase` (racing or finished), `racers` with ID, distance and effect or null, `standings` as ordered IDs and `cheer` (available, queued, active, spent or expired). Expired means the player finished without a boost starting. |
| RaceEvent | Engine. Each fact has `raceId`, `seq`, `atMs`, `kind`, `racerId` and the kind-specific fields below. The pair of race and sequence IDs is the event key. |
| RaceUpdate | Engine through Session to both UI and Commentary. One read-only `snapshot` and `events` containing only newly logged facts in order. Empty arrays are valid. Process a key once even on a repeated notification. |
| FinishRecord | Engine after the third finish. `raceId`, `ranking` with all three IDs, names, places, crossing times and tiebreak flags, and `events` with the complete log. No recap text or pending promises. |
| CommentaryView | Commentary to Session. Active `raceId` or null, visible `captions`, sound preference, voice status and current [operation error](../../../../src/shared/result.ts) or null. Each caption carries race ID, kind, plain text, priority, source event sequence references and applicable game time. The opening has no source event. |
| SessionPort | UI uses `dispatch(intent)`, `advanceTo(raceTimeMs)`, `read()` and `subscribe(listener)`. The listener reads the current screen and can unsubscribe. Only the current view may provide the phase, confirmed pair, race update, official ranking, narration and error. |

**Identity and time.** A session can have multiple races. Each race has its own sequence starting at 1 and unique ID even on replay. Racer IDs stay stable for the setup. Names may repeat. Use elapsed milliseconds since Go, excluding preparation and countdown. Distances are course units from 0 through 300. Sub-step events can carry fractional milliseconds. Never sort by rounded display time. Standings list first to last as of the snapshot. Pass places are one-based and describe the instant of the pass, even when the latest standings have changed.

**Individual approval follow-up.** The proposed expired state alone cannot distinguish an unused cheer from one accepted too late to accelerate. Use the [cheer evidence at the player's finish](../../plans/u-01-nfr-requirements-plan.md#cheer-evidence-at-the-players-finish) when reviewing the snapshot, incremental updates and final record with Commentary. The exact field representation remains open.

### Event vocabulary

| Kind | Meaning and additional fields |
| --- | --- |
| `habit-start` | `habit` and either a landmark `cue` (snack, scratching-post or zzz) or a chase `targetId`. Only the chase habit is an autonomous burst. |
| `habit-end` | `habit`, corresponding `startSeq` and `reason` (elapsed or finish). |
| `cheer-accepted` | The player spent the allowance. `queued` indicates the boost must wait behind an effect. A caption may acknowledge the cheer immediately. |
| `boost-start` | Actual player-caused acceleration. `cheerSeq` identifies the acceptance that funded it. |
| `boost-end` | `startSeq` identifies the boost. `reason` is elapsed or finish. |
| `pass` | `racerId` passed `passedId`. `place` and `passedPlace` give their new positions. A leader claim requires the latest snapshot to agree. |
| `finish` | `place` is final for this racer. `tiebreak` is true only for a seeded exact tie. The complete ranking comes from the record. |

An active effect references its start sequence. Use its habit ID or `cheer-boost` as its kind, with the target for chase. When preparing routine lines, bind a candidate by racer ID, kind and habit where relevant. Bind the actual sequence and time only on a matching event. Keep references within one race.

**Callbacks.** The mock and real Commentary interfaces use the same `setSound`, `clearRace`, `read` and `subscribe` contract. `prepare` returns a result with opening and routine lines. `observe` returns immediately. `finish` returns an eventual caption result. A current failure carries the operation, category and safe message. A stale success or failure has no view effect. A highlight receives a source event, supporting events and the latest standings. No commentary operation can write race state.

### Items for Commentary confirmation

The original handoff follows. See the [Commentary proposal](#commentary-and-audio) for the proposed resolution.

- Confirm the field names, fractional milliseconds, event kinds and routine keys, including the distinction between a queued cheer and acceleration. Include explicit cue references in highlight and recap claims.
- Confirm that the latest standings supersede an older lead claim, that the terminal update retires live work, and that `finish` clears chatter synchronously before its asynchronous recap. Agree on the exact freshness and speech cutoffs with the Commentary lead.
- Confirm the proposed handling of missed optional highlights. Preparation and recap remain required. Agree on safe error reporting through the view and on `clearRace` invalidating callbacks while preserving the replay sound preference.
- Confirm the example below as a shared fixture before implementing shared types. These points are pending. No outreach or sign-off is implied.

### Mock exchange

This is synthetic documentation, independent of any provider, seed generator or measured race. The wrapper groups three separate method inputs for convenience. For the first five seconds the imagined speeds of Biscuit, Pepper and Hoot are 10, 9.75 and 9.65 units per second. All use 10 afterward before applying effects. The sample update follows delivery of events 1–4. The final record repeats the entire log for recap.

- Sam cheers at 9,500 ms during the snack stop. At 10,400 ms Biscuit chases Hoot, the nearer rival. Only at 12,400 ms does the queued boost start.
- Hold a live claim that Pepper leads after event 2. Release it after event 10 and discard it from captions and speech. The eventual recap may still describe the earlier pass as history.
- Replay as `demo-2` before the `demo-1` recap returns. Release the old recap or a late error. Neither belongs to the new round. For a separate failure case, fail the active `recap` operation and retain its official places.

```json
{
  "brief": {
    "raceId": "demo-1", "playerId": "b",
    "racers": [
      {"id":"b","name":"Biscuit","habits":["snack-stop","chase-burst"]},
      {"id":"p","name":"Pepper","habits":["post-scratch"]},
      {"id":"h","name":"Hoot","habits":["nap-slowdown"]}
    ],
    "course": {"length":300,"snack":90,"scratching-post":165,"zzz":225},
    "possibleEvents": ["habit-start","habit-end","cheer-accepted","boost-start","boost-end","pass","finish"]
  },
  "update": {
    "snapshot": {
      "raceId":"demo-1","timeMs":10400,"phase":"racing","cheer":"queued",
      "standings":["p","h","b"],
      "racers":[
        {"id":"b","distance":90,"effect":{"kind":"chase-burst","startSeq":6,"targetId":"h"}},
        {"id":"p","distance":102.75,"effect":null},
        {"id":"h","distance":102.25,"effect":null}
      ]
    },
    "events":[
      {"raceId":"demo-1","seq":5,"atMs":10400,"kind":"habit-end","racerId":"b","habit":"snack-stop","startSeq":1,"reason":"elapsed"},
      {"raceId":"demo-1","seq":6,"atMs":10400,"kind":"habit-start","racerId":"b","habit":"chase-burst","targetId":"h"}
    ]
  },
  "record": {
    "raceId":"demo-1",
    "ranking":[
      {"id":"b","name":"Biscuit","place":1,"atMs":29800,"tiebreak":false},
      {"id":"h","name":"Hoot","place":2,"atMs":31175,"tiebreak":false},
      {"id":"p","name":"Pepper","place":3,"atMs":31325,"tiebreak":false}
    ],
    "events":[
      {"raceId":"demo-1","seq":1,"atMs":9000,"kind":"habit-start","racerId":"b","habit":"snack-stop","cue":"snack"},
      {"raceId":"demo-1","seq":2,"atMs":9125,"kind":"pass","racerId":"p","passedId":"b","place":1,"passedPlace":2},
      {"raceId":"demo-1","seq":3,"atMs":9175,"kind":"pass","racerId":"h","passedId":"b","place":2,"passedPlace":3},
      {"raceId":"demo-1","seq":4,"atMs":9500,"kind":"cheer-accepted","racerId":"b","queued":true},
      {"raceId":"demo-1","seq":5,"atMs":10400,"kind":"habit-end","racerId":"b","habit":"snack-stop","startSeq":1,"reason":"elapsed"},
      {"raceId":"demo-1","seq":6,"atMs":10400,"kind":"habit-start","racerId":"b","habit":"chase-burst","targetId":"h"},
      {"raceId":"demo-1","seq":7,"atMs":12400,"kind":"habit-end","racerId":"b","habit":"chase-burst","startSeq":6,"reason":"elapsed"},
      {"raceId":"demo-1","seq":8,"atMs":12400,"kind":"boost-start","racerId":"b","cheerSeq":4},
      {"raceId":"demo-1","seq":9,"atMs":12962.5,"kind":"pass","racerId":"b","passedId":"h","place":2,"passedPlace":3},
      {"raceId":"demo-1","seq":10,"atMs":13087.5,"kind":"pass","racerId":"b","passedId":"p","place":1,"passedPlace":2},
      {"raceId":"demo-1","seq":11,"atMs":13900,"kind":"boost-end","racerId":"b","startSeq":8,"reason":"elapsed"},
      {"raceId":"demo-1","seq":12,"atMs":16640,"kind":"habit-start","racerId":"p","habit":"post-scratch","cue":"scratching-post"},
      {"raceId":"demo-1","seq":13,"atMs":16690,"kind":"pass","racerId":"h","passedId":"p","place":2,"passedPlace":3},
      {"raceId":"demo-1","seq":14,"atMs":17840,"kind":"habit-end","racerId":"p","habit":"post-scratch","startSeq":12,"reason":"elapsed"},
      {"raceId":"demo-1","seq":15,"atMs":22680,"kind":"habit-start","racerId":"h","habit":"nap-slowdown","cue":"zzz"},
      {"raceId":"demo-1","seq":16,"atMs":24680,"kind":"habit-end","racerId":"h","habit":"nap-slowdown","startSeq":15,"reason":"elapsed"},
      {"raceId":"demo-1","seq":17,"atMs":29800,"kind":"finish","racerId":"b","place":1,"tiebreak":false},
      {"raceId":"demo-1","seq":18,"atMs":31175,"kind":"finish","racerId":"h","place":2,"tiebreak":false},
      {"raceId":"demo-1","seq":19,"atMs":31325,"kind":"finish","racerId":"p","place":3,"tiebreak":false}
    ]
  }
}
```

---

## Pet creation data

**Reconstructed on December 10, 2026** from [the shared types](../../../../src/shared/pet.ts) and [approved method contracts](../../../inception/application-design/component-methods.md).

| Data | Purpose and ownership |
| --- | --- |
| `CreationInput`, `Drawing`, `AudioClip`, `Transcript` | Browser owns drawing, text, and transcript. The recording is a separate temporary input sent to transcription. The drawing is the exported PNG with canvas dimensions and stroke count. |
| `Appearance`, `DraftCard`, `Conflict`, `CardEdit` | The draft combines appearance, zero to two catalog habits, and clarification questions. The Pet service validates local card edits and answers. |
| `PreparedExample`, `PetDraft` | A bundled example supplies source, draft card, and artwork. The Pet service tracks the current session and draft revision. The view tracks input fields and controls. |
| `ConfirmedCard`, `ConfirmedPet`, `Sprite` | The confirmed card includes selected answers and visual motion. The confirmed pet pairs that card with an image and records its session and revision. The artwork origin says drawing, generated, or example. |
| `Result`, `OperationError` | Operations return either a value or a categorized error. User-facing errors use plain text. |

The implementation proposes `snack-stop`, `chase-burst`, `post-scratch`, and `nap-slowdown` as the initial habit IDs. This reconstruction records the IDs used by PR #2. It assigns no race behavior and makes no contract change.

## Commentary and Audio

Proposed for review. Reuse the [mock exchange](#mock-exchange) as a cross-area test fixture. Its historical passes can inform recap even if ineligible for live calls. Retain the public RaceBrief, RaceUpdate and FinishRecord field names, IDs and fractional milliseconds. Sequence numbers order ties. Identify duplicate display names by lane. Keep seed, microphone input, drawing and keys out of the commentary exchange.

A prepared cue belongs to one race. Address routine lines by racer ID, event kind and habit for habit starts, or queued flag for cheer acceptance. A boost has its own cue. Opening has empty refs. Routine and highlight captions carry the triggering sequence. Highlight facts include both racer IDs, the lead change and current standings. Recap claims cite finish sequences plus relevant habit, pass and boost sequences. A cue is invalid once its race is retired. Keep the existing visibility hook. Distinguish real speech ready/playing from simulated or unavailable audio.
