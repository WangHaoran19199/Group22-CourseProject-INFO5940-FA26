# Draw & Dash user stories

**Approval history** — Group 22 approved the original stories on November 24, 2026, under the [story generation plan](../plans/story-generation-plan.md). The December 17 review clarifies the same 14 player outcomes using the [accepted build](../../construction/build-and-test/build-and-test-summary.md). See the [story map](../application-design/unit-of-work-story-map.md) for the three lead areas within U-01.

**PR #3 follow-up** — Group 22 [approved](../plans/story-generation-plan.md#question-4) the added Canvas Undo and creation retry criteria. They reflect the [approved requirements addendum](../requirements/pr3-follow-up-requirements.md).

**Player** — All stories follow [Sam, the casual player](personas.md#p-01). The five creation situations belong to this same player. Requirement IDs refer to the [approved requirements](../requirements/requirements.md) and the [clarification record](../requirements/requirement-verification-questions.md).

## Creation

### US-01 Start with a sketch, a description, or an example

**Persona** P-01 · **Requirements** FR-01, NFR-03, NFR-04, NFR-06

As a casual player, I want to start with whatever I have in mind, so I can enter a pet even if I don’t want to draw or type.

**Acceptance criteria**

- A drawing alone, typed text alone, and a drawing with typed text each lead to pet review. Before submitting, I can see which selected inputs will be sent to OpenAI.
- With two strokes on the canvas, erasing one leaves the other visible. Clear Canvas removes all strokes. If I keep a typed description, I can still submit it on its own.
- With two distinguishable strokes on the canvas, selecting **Undo** removes the latest stroke and leaves the first visible. If I submit and confirm at that point, the artwork shows only the remaining stroke. If I undo both strokes before submitting, **Undo** is disabled and a blank canvas follows the existing input rules.
- Selecting a bundled example opens its editable card and source without another interpretation. If I change the source, I get a fresh interpretation before confirming. A direct habit edit needs no new interpretation.

### US-02 Describe a pet aloud

**Persona** P-01 · **Requirements** FR-01, NFR-04, NFR-05, NFR-06

As a casual player, I want to describe my pet aloud and correct what the game heard, so a misheard word doesn’t change my idea.

**Acceptance criteria**

- Microphone permission is requested when I choose to record. When recording ends, capture stops and the microphone tracks are released. If I leave Describe before permission arrives, the microphone is released and no late recording changes my pet.
- After transcription, I can change “likes naps” to “likes snacks”. When I submit, the corrected words are used in review. Voice alone is sufficient.
- With a drawing, typed text, or both already supplied, I can add a spoken description. The review accounts for the other inputs and my edited transcript.

## Review and confirmation

### US-03 Settle what the game understood

**Persona** P-01 · **Requirements** FR-02, FR-05, FR-09, NFR-04, NFR-06

As a casual player, I want to correct the pet card and answer questions about conflicting details, so the racer reflects what I meant.

**Acceptance criteria**

- The card shows the proposed appearance and zero, one, or two special habits. I can correct the interpretation before confirming. A race can start only after confirmation.
- Given a winged drawing and the description “cannot fly”, I get a focused clarification. If I confirm the wings are decorative, they remain visible and the pet gains no flight behavior.
- An unsupported effect in a model response cannot enter the confirmed race rules. A pet with no special habits can still be confirmed and raced.
- If interpreting my pet description fails, the message identifies interpretation and tells me to select **Create pet**. My inputs stay available. When the retry succeeds, the message clears and I reach pet review.

### US-04 Race my original drawing

**Persona** P-01 · **Requirements** FR-03, FR-05, NFR-06

As a casual player, I want to recognize my own lines on the track, so the pet I drew is the one I see race.

**Acceptance criteria**

- With a supplied drawing, the confirmed sprite uses that artwork, including after I add text or speech. A distinctive feature such as a drooping wing stays recognizable during movement.
- If I change only a habit, the approved drawing stays the same. During a visible reaction, the game moves the static artwork and can add a prop or effect.

### US-05 See a pet I described take shape

**Persona** P-01 · **Requirements** FR-01, FR-03, FR-09, NFR-05, NFR-06

As a casual player, I want to see the creature I imagined even when I have no drawing, so I can recognize it on the track.

**Acceptance criteria**

- For text alone, voice alone, or text and voice together without a drawing, confirming the appearance produces a static, simple hand-drawn-style sprite. In a fixture describing a blue, three-eared pet, those confirmed features can be compared with the displayed sprite.
- The race animates the same sprite. A later habit-only change reuses the approved artwork without another image-generation request.
- While the image is being made, card fields are locked. I can leave Check and edit again. A late image cannot move me to Ready.
- If generating my pet's image fails, the message identifies image generation and tells me to select **Confirm pet**. My edited card stays available. When the retry succeeds, the message clears and I reach Ready with the confirmed artwork.

## Racing and commentary

### US-06 Watch my pet’s habits play out

**Persona** P-01 · **Requirements** FR-04, FR-05, NFR-01, NFR-03, NFR-06

As a casual player, I want to see why my pet fell behind or caught up, so a funny loss is as understandable as a win.

**Acceptance criteria**

- Choosing **Start Race** from Ready puts my confirmed pet in the middle lane between two bundled computer pets on one fixed course. They finish autonomously in about 30 seconds, using the same movement and habit rules.
- With sound muted and captions covered for observation, a teammate can identify the dog dipping toward a snack and pausing, or the cat scratching a post. Reusable effects such as pause, slow, and burst make the behavior visible.
- If a rival passes a dog during its snack pause, a chase cannot accelerate the dog during that pause. Once the pause ends, a still-eligible chase can begin and be seen. With zero habits the pet still completes the course.

### US-07 Choose my moment to cheer

**Persona** P-01 · **Requirements** FR-04, NFR-01, NFR-06

As a casual player, I want to decide when to give one cheer, so I can take part while the race still runs itself.

**Acceptance criteria**

- When I use an available cheer during the race, the engine records one timed cheer and the control shows it has been used. A second attempt cannot apply another cheer.
- If I Cheer during a snack stop, I see both the snack and queued Cheer, even after a lead-change caption. My pet finishes any active or due habit before boosting. If it finishes the race first, the recap distinguishes a spent Cheer from an actual boost.
- If I never cheer, all three racers can finish and the engine still produces an official ranking.

### US-08 Follow the opening and routine race calls

**Persona** P-01 · **Requirements** FR-06, FR-07, NFR-02, NFR-05

As a casual player, I want the introduction and routine calls to match what I see, so I can follow a race even with sound off.

**Acceptance criteria**

- The introduction and routine calls are prepared before racing. I see the opening once when the three-second countdown starts, after artwork and commentary are ready. An opening that missed the countdown cannot start playing after Go.
- When the dog stops at a snack, its matching prepared caption appears without waiting for a live model response. In a round without that stop, the snack call never appears.

### US-09 Catch a live highlight while it matters

**Persona** P-01 · **Requirements** FR-06, NFR-01, NFR-02, NFR-05

As a casual player, I want a surprising overtake called as it happens, so the commentary helps me notice who passed whom.

**Acceptance criteria**

- A pass into first can receive a live call from two seconds into the race if my pet takes or loses the lead. A pass between rivals alone does not trigger a request. The caption identifies the actual racers and who took first.
- While a live response is pending, racers keep moving and the cheer control still works if unused. Duplicate submissions for the same highlight are suppressed, with at most one live highlight request in flight and at most two attempts per race.
- A highlight expires when it is over three seconds old, the leader changes, the race ends or I leave it. Regaining a lost lead cannot revive the earlier call.

### US-10 Hear the action and mute it mid-race

**Persona** P-01 · **Requirements** FR-06, FR-07, FR-09, NFR-02, NFR-06

As a casual player, I want to hear calls while I watch my pet and silence them instantly, so I can choose how to follow the race.

**Acceptance criteria**

- With browser speech enabled and the narrator free, I hear the snack call while the race is running, recognize the dog dipping toward the treat, and mute it mid-line. Speech stops and its queue clears immediately. Racers and captions continue.
- Routine lines that arrive during speech are captioned and their audio is skipped. A selected live overtake can be spoken during the race if still current. Only one line speaks at once and at most one highlight waits. A fresher or higher-priority highlight can replace the pending one. A delayed routine cannot start speaking after its action is obsolete.
- Sound on / Mute is available from the start screen through results. Unmuting starts with the next eligible line. On a device without a usable voice, I see the sound status and can follow the captions.

## Results

### US-11 See the official finish order

**Persona** P-01 · **Requirements** FR-04, FR-08, NFR-01, NFR-02, NFR-06

As a casual player, I want to know where everyone finished as soon as the race ends, so I can tell the result even if the narrator is still catching up.

**Acceptance criteria**

- At the finish the three pets appear in engine-determined order, even when a live line or the recap is pending. In-race chatter clears and a late line cannot change the ranking.
- Repeating a simulation with identical confirmed racers, course, timed inputs, and seed (if used) reproduces both the official event order and ranking. Different narrator wording has no effect.

## Recap

### US-12 Understand a moment that affected the result

**Persona** P-01 · **Requirements** FR-07, FR-08, NFR-01, NFR-05

As a casual player, I want a short explanation of what my pet did, so I can connect the finish order to a moment I saw.

**Acceptance criteria**

- If the log records a cat passing the dog during its snack pause, the AI recap can explain that loss of position. Each factual claim agrees with the log and official ranking. A round without a cheer cannot credit one.
- If my pet was involved in no passes, the recap uses a recorded habit and my finishing place when available. Without a pass or habit, it reports the winner and Cheer outcome without inventing a cause.
- I can read the whole recap alongside the ranking. With sound enabled and available, I hear every sentence in order, including the last one. Muting or replaying partway through cancels the remaining sentences.

## Replay

### US-13 Race again with the same pet

**Persona** P-01 · **Requirements** FR-03, FR-04, FR-07, FR-08, NFR-02, NFR-05, NFR-06

As a casual player, I want to try another round with my confirmed pet, so I can try a different cheer without recreating the character.

**Acceptance criteria**

- Choosing replay within the session reuses the confirmed card and sprite, including a previously generated sprite. The new race starts with one available Cheer, a new seed and a fresh event log. Back from the race or results returns me to Ready with the same pet.
- A line queued, speaking, or returned late from the previous race cannot become a caption or be heard in the new round.

### US-14 Restart when a required AI step fails

**Persona** P-01 · **Requirements** FR-09, NFR-02, NFR-04, NFR-06

As a casual player, I want to know which step failed and have a way to start over, so I can get back to the game.

**Acceptance criteria**

- If a required request fails, the message names the operation and offers restart. For example, a failed sprite request identifies pet image creation, and a failed recap identifies the recap.
- If preparation fails, the race does not start. If the recap fails, I still see the three places and can race again. Missing an optional live call does not stop the race.
- After restart, I can begin a new creation or select a prepared example. Outstanding text and speech from the failed session cannot appear in the new one.

The creation-specific FR-09 retry checks are in [US-03](#us-03-settle-what-the-game-understood) and [US-05](#us-05-see-a-pet-i-described-take-shape).

## Requirement coverage

| Requirement | Review topic | Stories |
|---|---|---|
| FR-01 | Create with fresh inputs or examples | US-01, US-02, US-05 |
| FR-02 | Review, correct, and clarify | US-03 |
| FR-03 | Preserve or generate artwork | US-04, US-05, US-13 |
| FR-04 | Autonomous race and timed cheer | US-06, US-07, US-11, US-13 |
| FR-05 | Observable sequential habits | US-03, US-04, US-06 |
| FR-06 | Opening, routine captions, and live highlights | US-08, US-09, US-10 |
| FR-07 | Spoken commentary and sound controls | US-08, US-10, US-12, US-13 |
| FR-08 | Official results, grounded recap, and replay | US-11, US-12, US-13 |
| FR-09 | Failed requests and unavailable speech | US-03, US-05, US-10, US-14 |
| NFR-01 | Reproducible engine results and grounded claims | US-06, US-07, US-09, US-11, US-12 |
| NFR-02 | Timely captions, speech, and ranking | US-08, US-09, US-10, US-11, US-13, US-14 |
| NFR-03 | Local runtime | US-01, US-06 |
| NFR-04 | Session privacy and validated inputs | US-01, US-02, US-03, US-14 |
| NFR-05 | Provider usage and budget | US-02, US-05, US-08, US-09, US-12, US-13 |
| NFR-06 | Verification strategy | US-01, US-02, US-03, US-04, US-05, US-06, US-07, US-10, US-11, US-13, US-14 |

## Verification across the journey

- **Local play (NFR-03).** Walk through creation to replay on the demo laptop using the selected vanilla TypeScript, Vite, HTML5 Canvas, Node.js, npm, and loopback Express setup. The browser runs the simulation. Hosted AI requests go through the local server and need internet access.
- **Privacy (NFR-04).** Check the disclosure before sending selected inputs, microphone access on record, and capture release on stop. Inspect the client configuration for exposed keys and the application logs for raw or generated content. Try an oversized or unsupported input and an invalid model effect. Verify that submissions stay in application session memory and are discarded locally at session end. Provider retention is separate.
- **Cost (NFR-05).** Use mocks in routine development and automated tests. Bundle the two computer pets and reuse confirmed sprites. The $20 budget includes $5 reserved for rehearsal and the demo. Each race permits at most two live highlight attempts, plus one preparation batch and one recap. The [technical environment](../../../technical-environment.md) records the planned models, request policy, and cost assumptions.
- **Tests (NFR-06).** Use Vitest examples and partial fast-check properties for the one-cheer limit, zero through two habits, sequential effects, repeatable race order, and lossless data round-trips where applicable. Preserve failing seeds and shrunk cases. Use Playwright with mock responses for independent and combined inputs, clarification, sprite use, race, captions, mute, recap, replay, and failures. Separately observe actual microphone capture and audible mid-race playback on the demo laptop.

## Scope and open details

Extra courses and same-device multiplayer are optional after the core round works. Online multiplayer, accounts, a pet database, persistent care or training, a tool-calling race director, hosted voice generation, and per-pet skeletal or video animation are outside the demo.

The [requirements](../requirements/requirements.md#scope-boundaries-and-open-decisions) link to the accepted design rules. [Cheer timing remains an open balance observation](../../construction/build-and-test/build-and-test-summary.md#open-gameplay-limitation). US-07 guarantees a single timed input per race. It does not guarantee that a different press time changes the finishing place.
