# T111. Compare fresh sim-34 games to sim-32

Run a complete local series on the [sim-34 production tree](../../../FAF3840.md#edition-under-test).
The comparison is the original [sim-32 series](../T86/README.md).
D11 changes desktop resources and sim-34 changes three models.
Predict no change to the live history unless a gameplay consumer uses
a changed input. The old A29 game observed all seven proposed names.
Test that recording separately in [T110](../T110/method.md).

## Plan

Use the [T52 batch order](../T52/batches.json), [ordinary server
and reader](../../../reproduction/pins.json), unchanged [T52 settings
and rejection rules](../T52/README.md) and the [T51 outcome check](../T51/README.md).
Select the trailing `--edition sim-34` option of `tools/atlas-trial.mjs`.
Use one new directory per batch. Never reuse an interrupted output.
Hash the complete installation and tools before and after use. Keep
separate profiles and working directories. No additional assets,
pacing changes or custom recorder.

1. Verify each of 54 field IDs occurs once and the roster fills
   every declared seat. Use seed 4165, speed 10, default lead,
   reader focus minus one. Verify all 277 army slots. Preserve each
   [match and reference recording identity](../T86/fresh.tsv).
   Require exact match bytes. Reopen the old server and reader data.
   Require agreement with the [historical outcomes](../T86/outcome.tsv)
   including the six strict failures. Do not manufacture an old row
   or reuse a trial from another edition.
2. Start A29 separately with a 112,000-beat cap and 21,600 seconds
   per process. Run the other groups with a cap of 28,000 and
   7,200 seconds. Each group runs in its specified order. Independent
   groups may overlap. Do not run the reader until its server exits
   and the recording has a receipt. Keep a natural end separate
   from reaching the cap, timeout or host interruption.
3. Authenticate each native recording. Verify the actual players,
   field, seed and command authority. Check the reader's ordered
   registrations and file reads.
   Compare server and reader state at every beat from zero through
   the game end, computed checks every 50 beats and later rows
   separately. Require one report from source zero at each scheduled
   beat and no extras. Check payloads, order, prior advances and
   actual EOF with a second [byte scan](../T86/commands.md).
   A missing report has no delivery time. Never infer it from a digest.
4. Reconstruct the independent reader's result, last result time per
   army and end marker from the Sync dump and lane sizes. Verify
   checks, states and outcomes even for rejected recordings.
   Store the strict verdict, outcome verdict and conjunction separately.
   Count all cases, including crashes, setup failures and missing evidence.
5. Compare the two servers over the shorter live interval. Compare each
   stored report by source and measured beat, separately from delivery.
   Count first and total differences in each stream, ordered command
   bytes and unmatched tails. Compare result strings, build counts
   and winners between servers. Compare each army's result time
   between T51 readers. Compare warning categories and retain any
   surviving or new selector errors. The ordinary tools leave
   successful live calls unobserved. Require a separate identified
   observation of those calls before claiming a fix.
   Record disagreements even on otherwise successful games.
6. Reopen the inputs independently. Confirm the first difference and
   every terminal value. Reject a changed file, dropped failure,
   swapped field, unpaired row, altered command, missing report, shifted
   outcome, invalid end, unobserved later row and mixed edition.
   Keep terminal rows separate from post-game observations.

## Interpretation

A strict self-replay proves only the measured game in that installation.
A same-winner result cannot cancel a different earlier state. Any changed
game needs a separate intervention on the affected input and a reverse
change in the other background. Do not use the number of passing
Atlas trials as a count of compatible original maps. The [rights and
release conditions](../../../changes/2026-12-27-review-boundary.md)
apply to the whole series.
