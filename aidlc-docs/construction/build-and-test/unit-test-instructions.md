# Unit and property tests

Run from the repository root after [setup](build-instructions.md). Use a fresh PowerShell window. The tests use fixtures, including a local Express listener and controlled speech callbacks.

```powershell
$env:PET_PROVIDER = 'mock'
$env:FC_SEED = '594022'
$env:FC_PATH = $null
npm test -- --pool=threads
```

At `b0766bc` expect 138 passes across 18 files, zero failed or skipped, and a successful exit. Vitest prints results to the terminal. The repository has no required percentage coverage threshold. For focused checks use a file filter such as `npm test -- --pool=threads tests/unit/commentary-api.test.ts`. Always rerun the full suite afterward.

| Area | Examples and generated checks |
| --- | --- |
| Pet | Strokes and Undo, validation, card edits, conflict resolution, recording cleanup, provider fixtures and artwork reuse |
| Race and Session | Habit order, one Cheer, crossing ties, ranking, timing partitions, replay, restart and geometry |
| Commentary and Audio | Cue and evidence selection, JSON round trips, bounded requests, stale response rejection and cancellation during a multi-sentence recap |

## Replay a property failure

[Vitest setup](../../../tests/unit/setup.ts) configures fast-check and logs the seed. The [quality job](../../../.github/workflows/quality.yml) runs type checking and the full suite with seed 594022. Keep automatic shrinking enabled. Save the test name, synthetic minimized case, seed and path. Record the engine seed and timed commands separately. Investigate inconsistent results even if a rerun passes.

For example, replay the previously corrected simultaneous Cheer and habit case.

```powershell
$env:FC_SEED = '594022'
$env:FC_PATH = '0:0:1:1:1:1'
npm test -- --pool=threads tests/unit/race-properties.test.ts -t "a frame on a habit boundary"
$env:FC_PATH = $null
```

Only one property should run here. Substitute the reported seed, path, file and title for a new failure. Clear the path before broader runs. This procedure covers PBT-08 in Partial mode.
