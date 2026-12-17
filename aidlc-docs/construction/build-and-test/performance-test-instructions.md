# Race timing and rehearsal

Test one local player and two bundled rivals. The [approved targets](../u-01/nfr-requirements/nfr-requirements.md#demo-laptop-targets) cover pacing, visual response and repeat use. Multi-user throughput and hosted stress testing are outside this game’s scope.

## Repeat the offline experiment

```powershell
npm exec --offline -- tsx tests/balance/race-balance.ts --seeds 100
npm exec --offline -- tsx tests/balance/race-balance.ts --seeds 500
```

The [runner](../../../tests/balance/race-balance.ts) prints JSON. Compare totals and each of 11 legal habit sets with the [recorded tables](../u-01/code/race-session-summary.md#offline-balance). Hold roster, course and seed fixed within each group. Compare no Cheer with presses at 2, 15 and 27 seconds. Report how often any press beats no Cheer and how often different press times change place. Investigate below 10% and 5% respectively. Expand to 500 seeds before proposing tuning. The larger sample includes the smaller one.

For the 4,400 primary races, measure Go to third crossing. Investigate a median outside 28–33 seconds or fewer than 95% within 26–35 seconds. Report median, p95, maximum and share in range. Keep extra queued and equal-racer controls separate. Simulation time cannot measure display latency.

## Presentation laptop

1. Record revision, Chrome version, refresh rate, viewport, zoom, provider mode and date. At 100% zoom check 1280×720, 1366×768 and the actual presentation window. Check keyboard, pointer, reduced motion, focus, captions and cues with fresh art and Biscuit. With captions covered and speech muted, ask an observer to identify the player, distraction, chase and boost.
2. At 1280×720 use three uninterrupted foreground runs with delayed mock highlight and recap. Exercise no Cheer, immediate Cheer and queued Cheer. Use the [timing method](../u-01/code/race-session-summary.md#demo-playability) and Chrome Performance recording. Aim for 60 fps. For each run report frame interval p95 and maximum, at least 95% at or below 34 ms, and no gap above 100 ms. Record stalls even on a later successful retry.
3. Compare delivered input with visible Cheer acknowledgment and the first terminal update with all three visible result rows. Each limit is 100 ms. Align input and terminal marks with frame captures. Divide the frame difference by capture fps for seconds. If only screen video is available, label the last visible finish as a proxy. A DOM update alone cannot establish paint time.
4. Use [demo steps 1–4](../../../DEVELOPMENT.md#pr-5-demo-checks) on the built mock server. Check real microphone permission, stopping and track release with synthetic speech. Listen for the introduction, snack, mute, unmute and every sentence of the recap. Interrupt another recap and confirm silence. Check unavailable voice separately. Record outcomes without retaining audio or player content.

## Authorized live rehearsal

Confirm access and remaining spend with Kelan first. The $20 total includes a $5 rehearsal and demo reserve. Use the team's private server configuration and verify live mode. Exercise a fresh pet with voice and generated artwork, then a prepared round. Check transcript corrections, appearance, grounded commentary, reuse on replay, request counts and actual charges. Record per-operation waits and errors, including sprite, opening, highlights and recap. No automatic paid retries.

Allow one preparation, up to two highlights with one outstanding, and one recap per race. Reject superseded highlights and responses older than 3 seconds. Check longer-wait feedback at 5 seconds and required commentary failure at 15 seconds with delayed fixtures. Preserve the ranking on recap failure. Return to mock mode after rehearsal.
