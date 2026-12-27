# T78 · Two more arrangements

**All six isolated comparisons agreed with their new reference.**
The [reserve plan](reserve.md) kept the selected S02, S06 and S09
models unchanged. For each placement, the unobserved and observed
reference readers and all corresponding substitutions produced
identical state, check, army 0 view, ordered entry and registry files.
All recorded observations within each group agreed. See the
[20 trials](reserve-trials.tsv) and [30 location and relationship
readings](reserve-poses.tsv).

| Field | Isolated substitutions | Entries through 60 | Later entries | Last state | Last view |
| --- | --- | ---: | ---: | ---: | ---: |
| final1 | S02 | 15,530 | 3,938 | 72 | 73 |
| final3 | S06 and S09 separately | 17,102 | 1,278 | 63 | 64 |

The fixed-height actors reported the requested positions and their
heading at ticks 5 and 8. At 8 the UEB0304 dependent reached height
16.5247498 and both URB4201 dependents reached 17.2761173. At 5 both
XRB2308 and its successor reported the new water location. The
successor named the intervening projectile as parent. The projectile
named the successor as launcher. By 8 the XRB2308 actor was absent.
The observer found all 28 expected objects per final1 pass. Each
final3 pass had 19 successful lookups and five expected absences.

## Why exit codes differ

Moving actors changed the measured state on both fields. All eight
final1 passes exited 1 with a beat 50 mismatch against the unchanged
recording, including the new reference readers. All twelve final3
passes exited 0 because that recording had only a report at 0.
Each reader still computed checks at 0 and 50. Compare each model
to its **same-placement** reference. This experiment leaves each
original replay verdict intact.

The scripts ran with the same pinned input recordings, terrain,
save, descriptor and reader as the [fixed tests](stationary-inputs.tsv).
There were eight common warnings and a startup traceback per reader.
The final1 mismatches add one warning per reader. All readers stopped
before a natural result. Each substitution supplied one generated
model read. R used only reference data for the corresponding inputs.
All six placements are local controls. They leave combinations,
simulation outcomes, rendering changes and live peers untested.

The [placement tests](reserve.test.mjs) verify the group assignments,
measurements and comparisons in the public records. The [design
checks](design.test.mjs) reproduce all nine generated trials from
sim-30, including the unsuccessful ones.
