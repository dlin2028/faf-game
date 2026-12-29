# T384 · Installed sim-93 shield comparison

Use the [sim-93 package](../../../reproduction/sim-93.md) and the
[separate families](../../../../tools/differential/BARRIER.md). Compare
each ordinary or observed job with its own sealed recording. Every row
below uses the installed candidate without an intervention. Keep the
[initial pilot](pilot.md) and [measured receiver responses](requirements.md)
separate from the comparison verdict.

| Family | Jobs | Live matches | Ordered matches | States | Unequal states | Unequal entries | Computed checks | Missing packets |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pilot | 8 | 4 | 4 | 3,208 | 78 | 78 | 72 | 0 |
| Land | 12 | 8 | 6 | 4,812 | 96 | 174 | 108 | 0 |
| Air | 4 | 4 | 2 | 1,604 | 0 | 0 | 36 | 1 |
| Sea | 4 | 4 | 4 | 1,604 | 0 | 0 | 36 | 0 |
| Civil | 4 | 4 | 2 | 1,604 | 0 | 0 | 36 | 0 |
| Sea survival control | 4 | 4 | 4 | 1,604 | 0 | 0 | 36 | 0 |

The first live and ordered entry failures occur at completed state 64
in the static and final groups for both shield settings, in ordinary
and observed jobs. The static trials differ at nine states with shields
on and 30 with shields off. The final trials differ at 18 and 30.
Each reader computed nine equal checks. No native mismatch appeared.
Checking only the scheduled reports would miss all eight failures.

The powered air probe lacks the final recorded report at 400 for
UAA0310 and XEA0306. The receiver measurements exist, but the paired
report leaves that contrast open. Of the other 20 receivers, 19 meet
both conditions in the initial trials. XES0205 dies in the initial
disabled trial and survives in the separate control. The comparison
ends at the cap. No job establishes terminal equivalence.
