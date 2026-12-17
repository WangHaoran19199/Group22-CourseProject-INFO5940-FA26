# Component methods

**Original design approved November 24, 2026.** The December 17 review aligns the handoffs and routes below with the accepted build. Browser signatures summarize responsibilities. See [Session ports](../../../src/browser/session/ports.ts), [race types](../../../src/browser/engine/types.ts) and [commentary messages](../../../src/shared/commentary.ts) for exact types.

## Data exchanged

| Contract | Meaning |
|---|---|
| `CreationInput / AudioClip / Transcript` | Selected drawing (optional), typed words (optional), and reviewed transcript (optional). A recording is a separate typed media payload used for transcription. Clearing the drawing preserves text and transcript. |
| `DraftCard / CardEdit / ConfirmedCard` | Appearance, zero to two supported habit IDs, and any focused conflicts and answers. Edits can update fields or answer a conflict. A confirmed card contains validated behavior and the player’s resolved choices. |
| `PetDraft / ConfirmedPet / Sprite` | A revision of source input and editable card, then a confirmed card paired with artwork. The sprite records its origin (drawing, bundled example or generated image) and which drawing or confirmed appearance it represents. |
| `PreparedExample / Appearance` | A bundled source input paired with its matching editable draft card. Appearance is the confirmed visual description sent for a generated sprite. A habit change alone leaves it intact. |
| `VoiceStatus / Listener / Unsubscribe` | Device speech availability or playback status, a no-argument change notification, and a function that removes a subscription. The device adapter may report unavailability after an attempted playback. |
| `RaceSetup / RaceBrief` | Engine receives a fresh seed, race and player IDs, three racers and the course. Commentary receives a browser-local brief with possible events and no seed. |
| `TimedInput / RaceSnapshot / RaceUpdate` | A player cheer with game time. A snapshot holds race ID, time, phase, positions, active visible effects, standings and cheer availability. An update holds that snapshot and newly logged events in engine order. |
| `RaceEvent / FinishRecord` | Each event has a race-scoped sequence ID, game time, type, affected racers and relevant prop or action. The browser checks eligible passes against the latest standings and keeps their sequence references locally. The finish record holds the race ID, official ranking, and completed event log with the racer names needed for narration. |
| `PreparedLines / Caption / CommentaryView` | Opening and event-keyed routine text. A caption has race ID, kind, text, priority, and applicable event reference(s) and time. For prepared routine text, bind those references when the matching event occurs. CommentaryView holds visible text, sound status, and any operation failure. |
| `ScreenState / PlayerIntent / SessionPort` | Read-only UI view of phase, draft or confirmed pet, latest race update, ranking, narration, and any error. Intents include creating, editing, confirming, cheering, muting, replaying, and restarting. SessionPort exposes dispatch, time advancement, reading the view, and change notification. |
| `Result<T> / OperationError` | A successful value or a failure carrying the operation, category, and safe player-facing message. A local correction or rejected input can return a field issue. An active required API failure offers restart. A superseded request cannot produce an error in the new draft or race. |

## Browser interfaces

### UI

| Signature | Contract |
|---|---|
| `mount(session: SessionPort) → void` | Bind the form, pointer and sound controls. Forward user actions and race-time updates. Subscribe to view changes so a late recap can appear after animation has ended. |
| `render(screen: ScreenState) → void` | Show the appropriate screen. Render generated strings as plain text. Draw the latest authoritative positions and apply each newly seen visual event once. |
| `startRecording() → Promise<Result<void>>` | Request permission only on record. If capture is unavailable, identify the input issue and leave drawing and typing available. |
| `stopRecording() → Promise<Result<AudioClip>>` | Finish the clip and release tracks on success, cancellation, or error. Disclose processing before sending the clip for transcription. |
| `releaseCapture() → void` | Stop any remaining tracks on restart, exit, or disposal. A late capture completion cannot populate a new session. |

### Session

| Signature | Contract |
|---|---|
| `dispatch(intent: PlayerIntent) → void` | Route actions to Pet, Engine via a timed input, or Commentary. Accept confirmation, start, replay and restart only in a valid phase. |
| `advanceTo(raceTimeMs: number) → void` | Advance an active race using elapsed game time and buffered inputs. Publish the engine update for UI and pass it to Commentary without waiting for HTTP or speech. |
| `read() → ScreenState` | Project the draft, current race snapshot, official result, captions and sound status for rendering. |
| `subscribe(onChange: Listener) → Unsubscribe` | Notify UI when the view changes, including after a user edit, provider response, or sound status change. Listener takes no arguments and reads the current view. |

### Pet

| Signature | Contract |
|---|---|
| `loadExample(example: PreparedExample) → PetDraft` | Copy a bundled source and matching card into review. Increment the draft revision, so an older fresh-input request cannot replace it. |
| `transcribe(clip: AudioClip) → Promise<Result<Transcript>>` | Request transcription through API. Expose the result for editing before interpretation. |
| `interpret(source: CreationInput) → Promise<Result<PetDraft>>` | Request a new proposal for fresh input or explicit reinterpretation. Attach it only to the matching draft revision. |
| `edit(draft: PetDraft, change: CardEdit) → Result<PetDraft>` | Update appearance, habits, or a conflict answer locally. Track unresolved questions and keep the source sketch. Return field feedback for an invalid edit. |
| `confirm(draft: PetDraft, previous?: ConfirmedPet) → Promise<Result<ConfirmedPet>>` | Validate resolved answers and supported habits. Select the supplied drawing, reuse matching artwork, or request a generated sprite. Return the accepted card and artwork as a pair. |
| `reset() → void` | Invalidate the draft revision and release transient submissions. A prepared example is copied again on the next selection. |

### Engine

| Signature | Contract |
|---|---|
| `start(setup: RaceSetup) → RaceUpdate` | Initialize the fixed course, three racers, empty log, and one available player cheer. Return starting positions. |
| `advanceTo(raceTimeMs: number, inputs: TimedInput[]) → RaceUpdate` | Apply inputs in game-time order, using reproducible simulation steps independent of display frame rate. Advance sequential habit effects and emit new ordered events. A consumed cheer cannot take effect again. |
| `result() → FinishRecord or absent` | Return the official order and completed log after all racers finish. During racing there is no final record. |

### Commentary

| Signature | Contract |
|---|---|
| `prepare(brief: RaceBrief) → Promise<Result<PreparedLines>>` | Select opening and routine phrases while artwork loads. Hold the opening until Session starts the countdown. |
| `showOpening(raceId: string) → void` | Release the current introduction once. A delayed opening cannot begin after Go. |
| `hidden(value: boolean) → void` | Silence playback and discard obsolete highlights while the page is hidden. Skip missed calls during catch-up. |
| `observe(update: RaceUpdate) → void` | Take the current snapshot and append new log facts once. Match routine lines and launch at most one live highlight request at a time. Completion uses the latest snapshot. |
| `setSound(enabled: boolean) → void` | Update sound preference. Mute cancels speech and clears the pending slot immediately. Unmute waits for the next eligible line. |
| `finish(record: FinishRecord) → Promise<Result<Caption>>` | Synchronously retire in-race captions, requests, and speech. Request the required recap from the authoritative final record and publish it if still on those results. |
| `clearRace() → void` | Invalidate the old race, pending responses and speech callbacks, clear captions, and cancel speech. Retain the current sound setting for the next round. |
| `read() → CommentaryView / subscribe(onChange: Listener) → Unsubscribe` | Let Session observe captions, audio status, and current-operation errors without introducing a race event bus. |

### Speech

| Signature | Contract |
|---|---|
| `status()` | Report ready, playing, simulated or unavailable voice status. |
| `play(line, current, parts)` | Recheck eligibility before speech starts. Keep one active job and at most one waiting highlight. For a recap, speak each sentence in sequence under the same job. |
| `stop()` | Cancel current and waiting speech, including any remaining recap sentences. Ignore callbacks from the retired job. |

## API

Six operations use four local POST routes. The three commentary operations share a [single handler](../../../src/server/commentary/routes.ts). Its JSON body is limited to 2 KiB and contains `op`, `cues`, `order`, `player` and `rival`. The reply contains validated phrase indexes (`picks`), a selected evidence index (`moment`) and the provider `mode`.

| Client method or operation | Local route | Contract |
|---|---|---|
| `transcribe(input: AudioClip) → Promise<Result<Transcript>>` | `/api/voice/transcribe` | A short recording after disclosure. Return editable text and release the original recording when it is no longer needed. |
| `interpret(input: CreationInput) → Promise<Result<DraftCard>>` | `/api/pets/interpret` | At least one selected drawing, typed description, or edited transcript. Return appearance, proposed supported habits, and focused questions. The server validates the proposed values. |
| `generateSprite(input: Appearance) → Promise<Result<Sprite>>` | `/api/pets/sprite` | Send the confirmed description. Return a simple hand-drawn-style static image suitable for scaling on Canvas. |
| `op: prepare` | `/api/commentary` | Select one phrase per opening, habit and Cheer cue in one batch. The browser supplies the names. |
| `op: highlight` | `/api/commentary` | Select a pass phrase using current lane order and player and rival lane indexes. The browser rechecks the lead before use. |
| `op: recap` | `/api/commentary` | Choose phrases for the winner and Cheer outcome plus an eligible moment when available. The browser derives cues from the final record and renders the recap locally. |

**Request ownership.** The browser links each reply to the current draft or race and rejects stale results and failures. Names, event references, the seed and the complete log stay out of commentary requests. The server validates the choice against the offered cues. The browser checks it again before rendering. A required operation failure offers restart. A failed optional highlight leaves the race running.

**Provider selection.** The approved plan uses `gpt-transcribe` for clips, `gpt-image-2.6-flare` for generated sprites, and `gpt-6.1-terra` for card interpretation and text. The server can override the default commentary model with `COMMENTARY_MODEL`. No switch to a different default was recorded. Speech playback uses the browser. See the [technical environment](../../../technical-environment.md) for planned provider endpoints and budget assumptions.

[Component responsibilities](components.md) · [Service sequences](services.md) · [Design overview](application-design.md)
