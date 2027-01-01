# T694 · Construction calls during release

All three builds start during the release animation. Each observer
records one emitter and three beam requests using slot 18. The beams
name the same product entity 3 and target selector -1. No request
required interpolation between keys.

| Delay from detachment | Order | First product and effects | Seconds in release | Key after snapping | Completed |
| --- | ---: | ---: | ---: | ---: | ---: |
| 3 | 255 | 258 | 0.1 | 3 | 282 |
| 5 | 257 | 260 | 0.3 | 9 | 284 |
| 7 | 259 | 262 | 0.5 | 15 | 286 |

Use the exact seconds and frame values in [requests.tsv](requests.tsv).
The earlier 257 poll is still at the end of the fold. The 258 call
belongs to the release, so the decrease in seconds between those two
observations is an action change. Each effect occurs before the end of
the release and the following sample advances. The displayed rate is
positive throughout. Do not use rate alone to classify a sample.

## Repeat

Use the [three delays](../../../changes/2027-01-01-moving-release.md),
the releaseTravel family and the [T691 procedure](../T691/README.md).
Verify the [ten identities](identities.tsv) including the unchanged
endpoint controls. Compare the six new recordings on sim-130 and with
each [T692 layer](../T692/README.md). Replay monitoring uses the same
Syrtis map, seed 9821 and stop beat 380. A failed local invocation
omitted the field directory and was excluded before a trial ran.

Each pass compares 2,286 live states, 2,286 views, 48 checks and
74,382 ordered entries. The six recordings have 7,782 markers. In the
three probes the baseline differs on 3,366 markers. Adding the arm
channels leaves six differences on the foot emitters. With both
changes all markers match. [Per-run totals](arms.tsv) distinguish
the controls, changed rows and shutdown output. All six cases already
match through the live cutoff. Keep the shared reader issues and
[late output](candidate-tails.tsv) separate. No release claim follows
from this test.

## Controller order

The [decoder](../../../../tests/helpers/release.mjs) reconstructs the
same five measurements as T691. Evaluate each action at the recorded
seconds with the [V2 frame ratio](../../../v2/evaluate.mjs) rounded
to binary32 before multiplication. Use the indicated key when inside
the snap tolerance. Preserve the scaled rest pose, unscaled key,
relative translation and rotation, pre-aim local, aim rotation and
post-aim local from the [local table](local.tsv). Compose the key
with inverse rest, scale relative translation once by binary32
3e051eb8 and combine with the scaled rest. Apply heading at 3 and
negative pitch at 13. Follow the ordered ancestors to 18, composing
into the body used for evaluation. Keep that body distinct from the
one observed at script entry.

Join [consumers](consumers.tsv) by case and event. Match sequence,
operation, selector and product against the observed effect, source
and call. The XYZ and forward vectors fit all 4,338 observations.
The 18 first-tick fits use inferred poses. World WXYZ is computed
along the chain. Forward alone cannot establish roll. These calls
establish the origin at request time and leave native attachment
behavior after creation outside the measurement.
