# T691 · Construction during detachment

The two unmodified command runs agree on construction, economy and
the result at the 380-beat cutoff. Both diagnostic runs expose an
attachment difference. The first occurs on script tick 40, event 8,
in the forward X component of UAL0301 slot 6. The first difference at
a build request occurs at 256 on the early path and 268 on the late
path. These are simulation calls for effects. Neither case establishes
a native beam hit or a changed match result.

| Script event | Early | Late |
| --- | ---: | ---: |
| Transport attaches, then detaches | 41, 252 | 41, 252 |
| Order | 253 | 265 |
| Prepare arm | 255 | 267 |
| Start, focus and effect requests | 256 | 268 |
| First positive progress | 258 | 270 |
| Completion, focus cleared | 280 | 292 |

The early builder can start in the air. Its first progress occurs on
land during release. Each run has 22 polls of increasing progress
with the builder focused on product 3. The requested point lies at
(328, 36.875, 186) and the product at (328.5, 36.875, 186.5).
For each diagnostic, one emitter and three beam requests use
Arm_Right_Build. Two other emitters request the foot positions on
257. Both the held end of group 83 and the start of 84 fit those XYZ
measurements. The [alternatives](foot-requests.tsv) do not uniquely
determine the phase or the foot orientation.

## Repeat the comparison

Use the [specified sequence](../../../changes/2027-01-01-release-construction.md)
and [Syrtis inputs](../T679/README.md). Set FAF_GAME_SYRTIS_FIELD to
the verified generated directory. Select releaseBuild in the existing
[case generator](../../../../tools/differential/cases.mjs). Retain all
four cases and the order of the generated scripts. The suffix a
identifies the ordinary script and p its observer. Match the script,
replay, manifest, engine and mount pins in [reference.tsv](reference.tsv)
and [identities.tsv](../T694/identities.tsv). Use fresh private
reference captures and the pinned scfa-re reader. Keep original data
and unscreened observations with the specification reviewer.

For sim-130 use manifest
`7821cb2f1124c30e9c660a10feff91f035cfdaca9d61892d6ead00a8259bcba9`.
Run the same four recordings with logsync and compare the ordinary
and observed executions before scoring a probe. The 1,524 live
states, 1,524 views, 32 checks and 49,572 ordered entries agree.
[Stored and computed checks](checks.tsv) agree in all runs. Preserve
the two shared reader issues per run and the [post-cutoff differences](tails.tsv).
No outcome beyond that interval is certified. The [controlled runs](../T692/README.md)
compare both animation changes on exactly these recordings.

## Reconstruct the measurements

Run `node --test tests/release-build.test.mjs`. The
[decoder](../../../../tests/helpers/release.mjs) rebuilds the five
ordered tables in [measurements.tsv](measurements.tsv) and the 5,188
markers. All indices start at one except for the native numeric slots.
Keep the decimal strings for the markers. A script tick is distinct
from a completed state. The operations table stores explicit arguments.
Polls index the work and bank tables. For each stage emit the body,
the controller clock and the six path points in order. Marker lines
are tick, tab, marker and LF after the same two column names.

Each [stage](stages.tsv) joins one timeline row and six pairs of
[local](local.tsv) and [world](world.tsv) rows on the chain
0 → 3 → 6 → 11 → 13 → 18. Each pair is local key slash world key.
Binary32 words are XYZ then WXYZ. Use the [V2 evaluator](../../../v2/evaluate.mjs)
and the timing and aim procedure in [T694](../T694/README.md).
World XYZ and forward are observed. World WXYZ is reconstructed.
All 2,892 positions and directions fit, including 12 on tick 40
where the body at pose evaluation is inferred. Do not use the
inference as a direct orientation measurement.
