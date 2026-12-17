# Integrated checks for U-01

The [dependency matrix](../../inception/application-design/unit-of-work-dependency.md) has one unit and seven internal handoffs. Use [the full Vitest suite](unit-test-instructions.md) for controlled callbacks and the [built game](build-instructions.md) for real HTTP with mock providers. Keep inputs synthetic.

## Browser journeys

In a separate terminal with port 5174 free and Chrome installed, run the same command as the PR browser job.

```powershell
npm run test:e2e -- --workers=1 --retries=0 --reporter=list
```

Playwright starts and stops a dedicated Vite mock server. Expect 16 creation, 12 race/session and 4 commentary cases. Check the terminal and any failure artifacts in `test-results/`. Listing tests only verifies discovery. Record launch failures separately from failed assertions.

| Stories | Exercise | Expected observation |
| --- | --- | --- |
| US-01–05 | Try a prepared example, a fresh drawing, typed text, corrected voice and combined input. Undo a second stroke, erase and clear. Resolve decorative wings. Change only habits. | Review precedes confirmation. Keep the submitted drawing or generate one sprite from confirmed appearance. Reuse it after habit edits. Disclose selected inputs before transfer. |
| US-06, 07, 11 | Start from Ready with both a fresh and a prepared pet. Finish without Cheer, then try two presses during a snack. | Three autonomous racers finish. Show at most one accepted Cheer. Keep the snack and queued Cheer visible together. Match all three places to Engine while recap is pending. |
| US-08–10, 12 | Delay a highlight through a lead reversal. Mute during narration, unmute and finish. Test unavailable voice. | No obsolete highlight, overlapping voice or stale callback. Captions remain. Recap agrees with the winner, recorded action and actual Cheer outcome. Check audible sentences separately. |
| US-13, 14 | Replay before recap, repeat five cycles in one tab, hide for five seconds and restore. Simulate failed interpretation, sprite, opening and recap using the test fixtures. Restart. | Ten independent finishes. Replay retains art and renews Cheer. Old work cannot overwrite the new race. Creation retries preserve input and identify Create pet or Confirm pet. Failed recap keeps places. Restart returns to creation. |

The [browser specs](../../../tests/e2e/) use synthetic media, clocks and delays. Repeat the ordinary ready-to-results and replay journeys on the built server. Use [the device checks](performance-test-instructions.md) to verify physical input, audio and timing.

## HTTP and privacy checks

With the built mock server running, use browser network inspection or a local HTTP client. Check 200 for the page, script and stylesheet. POST JSON to the following routes. The six operations share four endpoints.

| Endpoint | Synthetic request and expected response |
| --- | --- |
| `/api/voice/transcribe` | Supply a short synthetic audio clip with base64, mimeType and durationMs. Expect an editable fixture transcript. |
| `/api/pets/interpret` | Pass the transcript in the transcript field. Expect a normalized draft. Unsupported habits cannot reach the race. |
| `/api/pets/sprite` | Send the draft appearance. Expect an image data URL. |
| `/api/commentary` | Check prepare, highlight and recap. Inspect [the contract](../../../src/shared/commentary.ts) for valid lane order and cues. Expect mock mode, a choice per cue and a valid moment. |

Send an empty JSON object to each route and expect 400. A commentary JSON body above 2 KiB should return 413. An unknown API route should return 404. Check that only allowed race facts reach Commentary, credentials stay server-side and logs omit raw or generated content. Confirm microphone tracks stop and restart clears prior input. Record only counts and sanitized failures. Close the tab and stop the mock server.
