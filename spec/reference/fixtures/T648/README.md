# T648 · Sinking at the Syrtis shore

Use [the early and late trials](../../../changes/2027-01-01-shore-death.md)
and [the last seed change](../../../changes/2027-01-01-late-sinking.md).
The [runner](../../../../tools/differential/README.md) fixes both actors,
their orders and the generated field. Run `shoreDeath`, `shoreSeed`,
`shoreEarlySeed` and `shoreLate`. Each timing and match seed gets one
ordinary recording and one observed recording. Preserve the [input
identities](identities.tsv), [reference totals](reference.tsv) and
[resolved loads](loads.tsv) by case. Keep the two early and three late
comparisons separate even when the scripts have the same digest.

## Which pose is read

The [five pairs](summary.tsv) destroy URS0201 at script tick 179 or
219. During the first case it is leaving land. During the second the
transition has completed. Match the [operation order](operations.tsv)
and [clocks](clocks.tsv) by pair and stamp. The post-kill observation,
update, animation thread, selection and death thread retain the last
pose in that tick. The death clock starts at zero. Apply its first
new transform on the following advance.

The [action selections](choices.tsv) include two water branches. The
integer draws and indices are inferred from the seeded stream. The
loaded actions and playback rates are observed. Four pairs select
271. Only the early 9828 case selects 272. The additional late seed
9823 selects 271. Do not treat a draw count from utility calls as the
number of all draws in the simulation.

Follow [the 46 control bindings](controls.tsv) at their numeric slots.
Start with body XYZ and WXYZ. Use the effective group and fractional
frame, sample the local input, compose with inverse unscaled rest,
scale the translation and apply the delta to scaled rest. Compose
each result with its parent world transform. Check the [1,536 stages](stages.tsv)
including 25 held clock samples. The world WXYZ is reconstructed.
The measured world positions and forward vectors check the result.

[Fourteen effect reads and 244 seabed reads](consumers.tsv) include
five stops. The watcher compares Y minus 0.2 with the threshold at
that call. The effect uses depth relative to the selected point.
At tick 180 the early 9828 effect asks for slot 34. Its chain goes
through 0, 3 and 15. World XYZ agrees. The first unequal component
is forward X at 3. Slots 15 and 34 inherit the difference. See the
[zero-based event rows](differences.tsv).

## Isolated action check

Follow [T652](../../../changes/2027-01-01-second-sinking.md). Add
the 16 [numeric bindings](inputs272.tsv) to the ten controls on
the generated sim-127 action. Decode [each local input](channels272.tsv)
as 1,303 binary32 XYZ and WXYZ samples. A single word fills a lane.
Otherwise take comma-separated words in order. A word followed by
an asterisk and a count repeats that many times. Keep existing
generated selectors. Check the [two generated actions](layers.tsv)
and the [isolated components](isolation272.tsv). The
[descendant checks](exposure272.tsv) concern integer phases at
an identity body. They do not establish which consumers run.

[All ten sim-127 recordings](arms.tsv) match 5,210 live states and
views, 110 checks and 126,090 ordered entries. The full intervention
also matches all 5,076 markers. Withholding slot 3 alone reproduces
the three unequal directions. No consumer XYZ, wreck, branch, live
state or scheduled check changes here. All 22 trials retain unequal
output beyond the live comparison. The interventions are diagnostic
overlays. The [tests](../../../../tests/differential-shore-death.test.mjs)
verify sampled phases, leaving other sink sites and transitions open.
