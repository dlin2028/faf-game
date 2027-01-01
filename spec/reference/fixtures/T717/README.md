# XSL0301 feet on the release turn

The [two orders](../../../changes/2027-01-01-release-turn.md) differ
in the delay from actual detach to the redirect. Both use the generated
Syrtis slope. Compare each ordinary script against its probe through
beat 380. The four [reference recordings](arms.tsv) cover 1,524 states,
1,524 views, 48,516 ordered entries, 32 computed and stored checks,
and 9,102 markers. No army had a result by the cap. The [runner](runner.tsv)
used synchronous logging and allowed this case on the private map mount.
The [pair checks](paired.tsv) and [later output](tails.tsv) cover the
reference. These are local diagnostic runs.

## When to expect a footprint

The [command stream](orders.tsv) detached at script tick 252, moved at
253 and redirected at 257 or 261. At 258 only the later branch had a
[collision](contacts.tsv). It reported Left_Foot, read its world position
twice and created a tread with lifetime 4. No Lua random request was
observed there. Native draws remain unobserved.

| Candidate | Early contacts | Late contacts | Early unequal markers | Late unequal markers |
| --- | ---: | ---: | ---: | ---: |
| sim-131 | 23 | 29 | 3,589 | 3,683 |
| Arm controls only | 23 | 29 | 3,589 | 3,683 |
| Landing controls only | 0 | 0 | 1,279 | 2,334 |
| Both feet plus landing and arm controls | 0 | 1 | 0 | 0 |
| Installed sim-132 | 0 | 1 | 0 | 0 |

The three interventions used [T700](../T700/layers.tsv) over sim-131.
The full correction restores the genuine call. The arm intervention alone
left both [first callbacks](first.tsv) unchanged. The landing intervention
omits both foot controls. Its first difference is slot 10 X at tick 37,
instead of slot 3 X at the same tick. The walk stayed fixed. All 20
[comparisons](trials.tsv) agreed on live state and ordered simulation
entries. All had later view and entry differences, listed as stream,
first beat and unequal rows in `tail`. Neither poses nor callback count
establish a live desync.

## Recompute an observation

* Join [samples](samples.tsv) to the eight [stages](stages.tsv) by branch
  and serial. Body and transform fields use binary32 XYZ WXYZ in hexadecimal
  with the most significant digit first. Clocks give seconds, duration,
  fraction and displayed rate. The two floor fields are terrain heights.
  Each serial covers attach, detach, contact or a poll from D-1 through
  D+12. The row numbers identify positions in the private event stream.
* Start at [scaled rest](controls.tsv). Use [roots](roots.tsv) for slots
  0 and 1. For the six remaining slots use [T700](../T700/values.tsv) for
  424 and 425 and [movement values](../../../v2/attachments/movement-values.tsv)
  by digest for 426. Read one constant or one word per frame for each
  component. Check the digest on interleaved little-endian words.
* Apply [actions](actions.tsv) by row in first then second order. Round
  each operation as in [the evaluator](../../../v2/evaluate.mjs). Multiply
  time by the rounded final-index-to-duration ratio. Interpolate with
  the 0.001 key snap. Join that key with inverse unscaled rest, scale only
  the resulting translation, then join the delta with the previous local.
  Join the final local to its parent, using the owner serial's body at
  the root. World WXYZ is inferred. Its XYZ and rotated forward vector
  match all [6,024 measurements](reconstruction.tsv).
* The script tick 258 callback uses release key 6 and walk phase
  9.122958183288574. Its slot world position matches the pose at poll
  259. Transform the measured position into the callback body's frame
  to reproduce the reported local contact. The poll at 258 is too early.
* For each [overlap](timeline.tsv), apply 425 before 426. Reversing the
  order changes 595 of 680 projected points per branch. The final release
  key contributes through 83 of the 85 overlapping polls while its
  displayed rate remains positive. The [watch heights](watch.tsv) use
  the detector body's frame one tick before the poll. Both branches have
  two downward crossings before motion. Only the late left foot is below
  0.1 during overlap. The walk-only column is a numerical control.

```powershell
node tools/differential/main.mjs plan --family releaseTurn --out "$work/turn"
node --test tests/release-turn.test.mjs
```
