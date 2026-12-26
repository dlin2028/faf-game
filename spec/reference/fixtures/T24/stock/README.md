# Startup and targeting are separate tests

Use the procedure in [T20](../../T20/substitutions.md). Keep the
unmodified SCMP_006 recording and original scenario in a private
environment. Substitute the generated UAA0310 level-zero mesh as the
only overriding file. Compare at focus −1 and with the extra view
for army 3. Check every registered position and every live state and
packet from beat 0 to 75. The isolated test uses the reference inputs.
The full test uses the rest of sim-8. Require positive data operations
for the mesh and map and an unchanged recording hash.

| Generated model | Isolated | Full | Separate observation |
| --- | --- | --- | --- |
| [Saddle](saddle.tsv) | Exact | 12 changed states from 38 | A new heading exposed an error in both associated units. |
| [Two-part cradle](cradle2.tsv) | Exact | 12 changed states from 38 | Unit observations agree. The hovering carrier never damaged three intended targets. |
| [Keel](keel.tsv) | Exact | 12 changed states from 38 | Damage and removal timings agree at the three sites. |

The former first-beat difference is gone in all three trials. The
remaining 2,503 changed entries in 12 army views start at 38. Both
scheduled checks agree. The active attack trial is a different
configuration. The [combat](../attack/findings.md) and
[startup](../keel/findings.md) comparisons still show a non-unit
difference from tick 5 on synthetic scenes and check failure at 50.

The earlier designer saw the qualitative result of the first held-out
test after freezing the revised cradle. Its later retest is a regression
check. The two additional reserved scenes were measured independently.
The carrier generation and tests use the disclosed calibration samples.
The selected version must retain the one outstanding difference until a
new independent comparison establishes otherwise.
