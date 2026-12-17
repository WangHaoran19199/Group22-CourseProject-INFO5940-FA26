# Draw & Dash

*Draw it and erase it, draw and dash.*

INFO 5940 · Fall 2026 · Group 22 · Original proposal approved November 24, 2026 · Final build accepted December 17, 2026

| Team member | Cornell NetID |
|---|---|
| Haoran Wang | hw877 |
| Kelan Mao | km2268 |
| Ken Li | dl2362 |
| Wangxinzhu Zou | wz476 |
| Yiou Li | yl4498 |

- **Coding agents used by the team** — OpenAI Codex and Claude Code
- **AI-DLC version** — 1.0.1

## The problem and why we use an LLM

Draw & Dash is a standalone browser game for casual players who enjoy inventing unusual creatures and seeing what they do. A character creator with preset abilities makes it hard to express a specific personality, like a dog that gives up first place for a snack and then chases the pet that passed it. A multimodal language model can interpret a sketch and an open-ended description and suggest which supported race behaviors capture that personality. The player gets to see their own creature on the track and recognize the habits they imagined.

## How the game uses AI

Players can draw a pet, type a description, record one aloud, or combine those inputs. They can undo the latest stroke, erase individual strokes, clear the canvas, and edit a voice transcript before submitting it. OpenAI’s `gpt-transcribe` transcribes recordings, and `gpt-6.1-terra` uses the drawing or description to propose the pet’s appearance and up to two playable habits. The player can correct the proposal before confirming it. For example, if the sketch shows wings and the description says the pet cannot fly, the game asks whether the wings are decorative. The player’s drawing becomes the artwork shown on the track. If the player supplies only text or voice, `gpt-image-2.6-flare` creates a simple hand-drawn-style image from the confirmed appearance.

The local Express server calls OpenAI at specific points in the round. The race engine applies the same movement rules to all pets, handles habits one at a time, records what happens, and determines the official ranking. Before the race, the model selects phrases for the introduction and routine events. A pass into first involving the player can trigger a live call. At the finish, the browser uses the log to offer the model a choice of recorded moments for the recap. Names and the full log stay in the browser during commentary. During the race, browser speech synthesis can read routine lines when the narrator is free and selected live highlights while the event is still current. Players can mute speech and keep the captions.

## Final scope

In the local demo, one player can create a pet from scratch or start with a prepared example, race two computer-controlled pets, see the official ranking and a short AI recap, and replay with the same pet. Each race runs on one fixed course for about 30 seconds, and the player can choose when to cheer once. Simple motions make habits visible even with sound muted. For example, a dog dips toward a treat and pauses, then may speed up to chase a rival. Additional courses, same-device multiplayer and an AI race director were outside the final build. The initial API budget is $20, including $5 for rehearsal and the demo. The team [reported successful live access](aidlc-docs/construction/plans/build-and-test-review-questions.md#rehearsal-evidence). Detailed latency and spending figures were not recorded.

## How we worked together

We met in person once a week and used instant messaging to coordinate between meetings. The [Construction guide](aidlc-docs/construction/README.md) explains how three team members each led one area of **U-01**, the single unit of work covering the entire game. The areas were Pet Creation and Review, Race and Session, and Commentary and Audio. Kelan Mao coordinated the shared AI-DLC workflow. All five members discussed major decisions and reviewed the work together.

## Play the local race

Install **Node.js 24 LTS** with npm. From the repository root, run `npm ci` to install the locked dependencies. Choose one of the following modes.

### Quick start with mocks

Run `npm run dev:mock` and open [the mock game](http://127.0.0.1:5173). The browser uses local examples, simulated AI responses and simulated speech. No API key is needed.

### Built game with browser speech

1. If you do not already have a local `.env`, copy `.env.example` to `.env` in the repository root. Keep this file private.
2. For **mock responses**, leave `PET_PROVIDER=mock`. For **live OpenAI requests**, create a key in the [OpenAI API dashboard](https://platform.openai.com/api-keys), set `OPENAI_API_KEY` in `.env` and remove the `PET_PROVIDER=mock` line. Live mode requires internet access and access to the models listed above. API charges may apply.
3. Keep `API_PORT=8787` and leave `COMMENTARY_MODEL` blank to use the defaults. The optional model override affects commentary only.
4. Run `npm run build`, then `npm start`. Open [the local game](http://127.0.0.1:8787). Check the terminal for `pet provider: openai` or `pet provider: mock`. A missing key selects mocks. Restart the server after changing `.env`.

### Try a round

Select **Biscuit** or make a pet, confirm the card and press **Start Race**. Watch the middle lane. Try **Cheer** during the snack break with a click, Enter or Space. The button acknowledges the press immediately. If Biscuit chases first, the cheer waits for a free turn. The engine publishes all three places before the recap returns. **Race again** keeps the artwork and draws a new seed. **Back** restores Ready. **Restart** clears the session.

The built app uses browser speech with captions. Mute keeps the text visible. Without a usable voice, follow the captions. In live mode, the model selects compatible phrases and recap evidence. The browser inserts names and official positions. Each race allows one opening batch, up to two live highlight requests and one recap. A pass qualifies for a live call when the player takes or loses first place at or after two seconds. Old highlights expire after three seconds or a lead reversal. See the [accepted Build and Test results](aidlc-docs/construction/build-and-test/build-and-test-summary.md) and [open Cheer timing observation](aidlc-docs/construction/build-and-test/build-and-test-summary.md#open-gameplay-limitation).

## Run the tests

Run these commands from the repository root after `npm ci`. No OpenAI key is required.

- `npm run typecheck` checks TypeScript.
- `npm test` runs Vitest unit and property tests.
- `npm run test:e2e` runs Playwright journeys in mock mode. Install Google Chrome and leave port 5174 free. Playwright starts its own server.

[Development guide](DEVELOPMENT.md) · [Vision document](vision.md) · [Technical environment](technical-environment.md) · [AI-DLC state](aidlc-docs/aidlc-state.md)
