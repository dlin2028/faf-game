# Stage and compare T94

Read the [fixed arms and predictions](README.md) before measurement.
Use Node 24 in an empty private working directory outside the project.
With `FIXTURE` set to the T94 directory, run the tests once. The second
command stages the first anchor without launching a simulation.

```powershell
node --single-threaded --max-old-space-size=32 "$FIXTURE/stage.test.mjs"
node --single-threaded --max-old-space-size=32 "$FIXTURE/stage.mjs" D dry01
```

The CLI takes exactly `ARM NEWTAG`. Use 3 through 32 lowercase ASCII
letters or digits starting with a letter. Exclude Windows device names.
Each call creates a fresh `staged/NEWTAG` in the working directory and
prints that directory. Never reuse a tag, including after a failure.
Keep outputs separate from T92. The module also accepts a private
working directory as the third argument of `stage(arm, tag, home)`.
Reject links or non-directories at home, its parent or its staged folder.
Tests use a fresh temporary directory under the working directory.

## Qualify every comparison

Use the [T92 run procedure](../T92/run.md) with the following fixed choices.

1. Verify the T94 manifest, order, names, sizes and SHA-256 values against
   a fresh build before and after each attempt. Only `mount` belongs on
   the virtual path. Pass `match.lua` separately. Reject duplicate providers
   for the shared test ID. Keep receipts, profiles and outputs separate.
2. Use the same pinned sim-32, nine FAF 3840 packages, server and reader
   as T92. Keep the default command lead, speed 10, stop beat 75,
   reader focus -1 and army 0. Use each arm's own recording only.
   Retain every T92 identity, load, roster, warning, registry, trace,
   source, report, Advance, tail, replay and view check. No smoke subset.
3. Require live states and packets for beats 0 through 75, six ordered
   lanes per beat and checks at 0 and 50. Compare live and replayed
   states, and live, stored and recomputed checks. Keep shutdown rows
   separate. Record the whole packet, army field, lane widths and
   digests, and the union of ordered beat, lane and ID keys. Save both
   values and the first and last beat for each unequal stream and key.
4. Extract N at the same startup phase and in the same field order as
   [T92](../T92/results-navigation.tsv). Require each of the five layers
   exactly once per process with five nonnegative integer counters.
   Compare server and reader before comparing arms. Missing, ambiguous
   or disagreeing fields make the navigation comparison invalid.
   Preserve warnings, traces and raw evidence privately.

## Apply the stop rule

1. Run D, DW, P, L0, S0 and L in that order. Require D and DW to
   reproduce their respective T92 live streams and N. Check P against
   DW and all three dry negatives against D. Stop on a failed control.
2. Run E, S, H and J in order. At the first miss of the primary
   prediction, preserve it and repeat D and the offending arm once
   in new directories. Require each to reproduce its own streams and
   N. Continue the fixed grid only while a listed monotone rule still
   fits. Stop on an inconsistent repeat, a nonmonotone pattern or any
   change outside initial state and N. A different navigation partition
   rejects that separate prediction. Preserve the result without tuning.
3. After a complete qualifying grid, release RD once. If RD agrees
   with D, release RW once. Score the held predictions, then stop.
   A held miss ends generalization. Do not search other sites or levels.

Stop immediately on drift, a fault or an invalid comparison at any
stage. Preserve failed attempts and mark unopened arms unmeasured.
Before attribution, have an independent reader reconstruct the geometry
and recompute the equality partitions and first differences from the
retained rows. Report only screened aggregates. This capped local study
cannot establish a natural outcome, original-map agreement, standalone
operation, replay interchange with an ordinary peer or lobby service use.
