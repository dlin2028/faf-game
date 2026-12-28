# T218 · Build, activate and walk

Use the [T217 field and comparison procedure](../T217/method.md) with
[these script, recording and stream identities](trials.tsv). Start with
seed 9821. Supply resources and set the engineer's build rate to 10,000.
Issue a mobile build. Sixty ticks after the first complete observation
issue movement. Stop at beat 320. Keep 321 states and views and seven
scheduled checks per trial. The reviewers repeated each reference
advance stream. The [timings](animation-timing.tsv) and [action reads](access.tsv)
come from the same pinned reference setup.

| Unit | Body, complete, first walk at script ticks | Unequal beats through sim-76 | Consumer |
| --- | --- | --- | --- |
| URL0402 | 62, 91, 155 | 62–134 | Beam on slot 35 and selection |
| UAL0401 | 62, 115, 179 | 62–115 | Beam on slot 5 |
| XRL0403 | 11, 73, 137 | 74–122 | Selection while waking |
| XSL0401 | 63, 111, 175 | None | No read of the declared activation |

URL0402 and XRL0403 hold their actions at zero before completion.
They first advance at ticks 92 and 74. The observed unselectable
intervals are 91–134 and 73–123. An absent wake ends that wait
almost immediately. Both scheduled checks around XRL0403's
difference still agree.

UAL0401 selected the base action. Round to binary32 after each step.
Subtract 0.8 from the preceding completion fraction above the threshold,
multiply by five and cube the result. Hold zero below the threshold.
The first nonzero contribution is at 106. The two construction pools
retain the positions of slots 24 and 19 observed at tick 64.
The alternate action and other seeds remain untested.

Compare the [sampled attachment outputs](../../../v2/data/deployment.tsv)
separately from the [ordinary replay results](../../../reproduction/sim-77.md).
This test does not establish complete parity for leg placement.
