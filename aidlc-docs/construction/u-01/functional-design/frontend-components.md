# U-01 frontend components

## Race and Session

**December 15, 2026 · [Individual Functional Design approval](../../plans/u-01-race-session-functional-design-review-questions.md).** Based on the [individual selections](../../plans/u-01-functional-design-plan.md#race-and-session). Group 22 approval and Commentary coordination remain open. Gameplay values are provisional. The earlier [pet creation record](#pet-creation-screens) follows this design.

### Layout and interaction

Reuse the [creation interface](../../../../src/browser/ui/pet-creation-view.ts) and [visual tokens](../../../../src/browser/styles.css). At the 1280 × 720 demo reference size, the compact Ready view should put the pet, habits and **Start Race** in the first viewport. During play, give the three lanes the largest continuous area. Keep controls, captions and the progress strip outside the moving scene.

The session screen contains a persistent header, one active main view and the active operation's alert. The main view switches between creation, Ready, preparation, countdown, racing and Results. The following inputs are read-only projections of [SessionPort](domain-entities.md#shared-contracts). Local animation state can never change standings.

| Component | Inputs and local state | Interaction and output |
| --- | --- | --- |
| Header | Sound preference, voice availability, mock status | Keep Sound on / Mute reachable from Start through Results. Forward changes to Session. Show unavailable status with captions intact. Label mock mode. |
| Creation and Ready | Draft status, confirmed pair, habit badges, motion and start eligibility | Keep Change habits and Make another pet. Place a prominent red Start Race beside the compact preview. No confirmation means no start, even through history. |
| Preparation and countdown | Locked roster, current preparation status, opening and countdown | Replace repeat starts with visible progress. Show the opening above the starting grid and count down 3, 2, 1, Go. Back retires the attempt. |
| Race view | Snapshot, new events, images and per-race event cursor | Contains a full-course progress strip, three-lane Canvas, fixed lane labels, Cheer control and caption region. Send elapsed game time and player actions to Session. |
| Cheer control | Authoritative cheer state and transient press feedback | One native button supports pointer, Enter and Space. Show the response immediately, suppress duplicate activation and reflect the accepted state. Never move the sprite on a click alone. |
| Commentary region | Current captions, status, error and related event IDs | Display plain text. Keep the region steady as lines change. Subscribe after motion stops so the recap can appear later. |
| Results | Engine ranking, names, pictures, tiebreak flags and recap state | Immediately show three ordered rows with place, picture, name and **You** on the player's row. Label seeded tiebreaks. Leave space for the recap. Race again starts fresh preparation. Restart returns to creation. |
| Inline failure | Current operation, safe message and valid retry or restart actions | Name the failed step beside its control. Keep the alert visible until resolved or abandoned. An error must never cover the official places. |

### A readable side-scrolling course

- **Frame.** Keep familiar heavyweight uppercase type, cream paper, 3 px dark ink, square cards and hard shadows. Reuse red actions, aqua accents, yellow habit badges and green completion markers. Add a compact top strip with three identifiable markers on one start-to-finish scale. Stack labels or offset overlapping markers vertically without changing their distances.
- **Track.** Use three stable horizontal lanes with the player in the middle. Keep an outlined **You** pennant above the player and a matching fixed lane label. Position badges can change while lanes stay put. Display names as plain text and distinguish repeated names with the lane and player marker.
- **Scenery.** A hand-drawn park passes behind the runners. Keep the sky and lightly hatched hills quiet around the silhouettes. Place a snack stand at 90, a scratching post at 165, a shady nap spot at 225 and a bold checkered line at 300. Landmarks announce opportunities. Only a matching active effect animates a reaction in that lane. If an earlier effect delays a reaction past its landmark, repeat the small prop beside that racer when the effect actually starts.
- **Camera.** Follow the center of the whole pack with look-ahead. Fit the trailing and leading edges, including the sprites, pennant and action cues, inside padded bounds. Smooth the desired camera motion and scale, then enforce visibility every frame. Widen the view before a racer can leave it. Clamp at the start and settle on the finish line as the field arrives. Keep finished racers in frame until the last crossing. The progress strip always uses absolute distance.
- **Artwork.** Draw the exact confirmed image in a proportional box with a common ground anchor. Preserve transparent edges and distinctive features. Represent walk with a bob, hop with a small arc, roll with a rocking tilt and float with a drift. A habit pose overrides ordinary movement. Keep a small ground marker aligned with the authoritative distance so pose and image size cannot imply a different finish.
- **Reduced motion.** Use a stable course overview, fixed scenery and static pose or prop changes. Avoid camera sweeps, shaking, flashing and repeated bouncing. Keep race progress, labels, action symbols and sound controls available.

### Distinguishing the actions without narration

| Fact | Sprite and track cue | Control or label |
| --- | --- | --- |
| Snack stop | Dip toward the treat and stay in place. | Snack badge beside the lane. |
| Post scratch | Rock toward the post with short scratch marks. | Scratch badge. |
| Nap slowdown | Lower the pose, add Zs and visibly lose ground. | Sleepy badge. |
| Autonomous chase | Lean forward with directional ink streaks toward the rival. No cheer ring. | Chase badge. A queued cheer remains queued. |
| Cheer pressed | Show a short acknowledgment at the button immediately. Keep the current pose and speed. | Lock repeat input. On acceptance show **Cheer queued** with a waiting symbol when blocked. |
| Cheer boost starts | Show an expanding cheer ring and star marks around the player, distinct from chase streaks. | **Cheer active** from `boost-start` until the boost ends. |
| Boost ends or racer finishes | Remove the boost cue. Freeze the finish marker at the line. | **Cheer used** after the boost or on a clipped queue, or **Finished** if unused. No second charge. |

A queued cheer can coexist visually with the snack or chase badge. It cannot cause two simultaneous movement effects. Derive persistent poses from the current snapshot. Apply new one-shot cues once per race and sequence. If a slow frame delivers both start and end, never replay obsolete motion over the current pose.

**Individual approval follow-up.** A used allowance alone cannot tell a player whether the boost ever started. Check the [cheer evidence at the player's finish](../../plans/u-01-nfr-requirements-plan.md#cheer-evidence-at-the-players-finish) for the three distinct outcomes. Keep the distinction visible even if the last update contains several events.

### Validation, navigation and API boundaries

- Source changes invalidate stale Ready access. Keep the approved creation validation, disclosure and retries. Preserve the input on interpretation failure and edited card on image failure. Make Restart available at a current required failure. Send no invalid or superseded action to a new round.
- Keep available controls keyboard accessible with visible focus. Move focus to the new screen heading on transitions and announce important state changes through concise text. Avoid focus changes on every frame. Browser Back from any live race phase or Results returns to Ready and invalidates the round. Forward cannot restore retired state.
- The UI calls Session only. Pet owns transcription, interpretation and conditional image generation through [the three existing routes](../../../../src/shared/api-pets.ts). Commentary owns the proposed [prepare, highlight and recap routes](../../../inception/application-design/component-methods.md#api) and speaks through Speech. Ready, the camera, Cheer and official results require no independent backend endpoint. The mock adapter supplies narration states through the same boundary.
- During later verification, cover captions and mute speech. Ask a viewer to identify the player, a snack or scratch, a chase, a queued cheer and the actual boost. Compare the drawing at confirmation, racing and replay. Repeat at reduced motion, with a large lead and with delayed narration. Playtesting remains pending.

---

## Pet creation screens

**Reconstructed on December 10, 2026** from [the view](../../../../src/browser/ui/pet-creation-view.ts) and the [approved player stories](../../../inception/user-stories/stories.md).

| Screen | Player action and responsibilities |
| --- | --- |
| Start | Read the brief game explanation. Start creation or select Biscuit, Pepper, or Hoot. |
| Draw | Draw with selected colors and brushes, erase a stroke, clear the canvas, or skip. Export the visible drawing for review. |
| Describe | Type a description, record speech, or edit the transcript. The screen may be skipped when a drawing is supplied. |
| Send | See what selected input is sent for interpretation, then submit or go back. |
| Check | Correct appearance, name, or habits, answer questions, preview any available artwork, and confirm. |
| Ready | See the accepted card and sprite. Return to review or make another pet. The PR ends at this handoff. |

The view tracks navigation with the URL hash, including browser Back and Forward. It guards later steps against missing inputs or a changed card.

The approved amendment loads the example's source into Describe and uses the same step guards as fresh input if that source changes. Check disables card fields while sprite generation is pending and keeps navigation available. Its disclosure appears when confirmation will request generated artwork. Leaving Describe retires pending microphone permission and releases capture. A record attempt that has been abandoned cannot attach a late result to a different draft. [December 10 decisions](../../plans/u-01-pet-creation-amendment-design-questions.md)

### PR #3 creation follow-up

On Draw, **Undo** removes the latest visible stroke. The stroke count, navigation guards, and exported artwork use the updated drawing. The control is disabled on a blank canvas.

On Send, a failed interpretation points to **Create pet** and retains the submitted inputs. On Check, a failed image request points to **Confirm pet** and retains the edited card. Existing input and conflict guidance still applies. Superseded requests stay silent. [Approved plan](../../plans/u-01-code-generation-plan.md#affected-file-plan-for-the-pr-3-follow-up)

## Commentary and Audio

Proposed view flow: App header → persistent sound toggle and availability status. Race view → opening during countdown, current caption beside the track, official places and recap, or an operation-specific alert with Restart. Preserve existing gameplay controls and make the simulated-mode label accurate for each provider.

Start activates enabled browser speech. One line may speak and one fresh highlight may wait. Replace a pending highlight with a newer valid one. Show a routine call while busy but skip its speech. Mute immediately cancels playback and empties the queue without hiding captions. Unmute starts with the next eligible cue. Hide silences playback and suppresses catch-up calls. Restore shows current state without replaying old speech. Finish interrupts chatter before the recap. Verify in the demo browser with sound on, muted and unavailable.
