# T22 · Timing near the first construction transitions

The [main series](main/inputs.tsv) and [refinements](fine/inputs.tsv) use the same Relay Plain terrain, save, descriptor substitutions, T01 options, MatchSeed 4165, T22 driver, readers and observer checks as the initial T22 comparison. All input coordinates and orientations were chosen for this synthetic trial. The commanded land factory sits at (128.5, 16, 128.5). The builder starts at that X and height, displaced by 6, 8 or 11 units in negative Z. The engine receives the row's orientation as the warp input and receives the build order on tick 30. Verify the accepted position and stationary builder on each row before interpreting a timing difference.

## Sampling rule

The implementation team's independent prediction for an initial change from creation beat 55 to 56 used the following input heading magnitudes. A later step increased the predicted magnitude by 36 degrees and the onset beats by one. The predictor is a proposal to test. No orientation of the reference model was queried.

| Range | Positive heading | Negative heading magnitude |
| ---: | ---: | ---: |
| 6 | 44.67° | 50.20° |
| 8 | 46.26° | 50.40° |
| 11 | 47.55° | 50.57° |

The first 27 rows were fixed before the first measurement. Test both signs at each distance, 0.24 degrees below and above the prediction in magnitude. Test the next step at range 8, the third at 6 and the fourth at 11. Add controls at −51, −51.5 and −52 degrees in ascending range order. The last three controls ensure that the higher onset beat is visible beyond the narrow test pair. A prediction exactly on a rounded heading is left unspecified.

A second, adaptive phase locates narrower first-step intervals using only the measured reference creation beats. Consider one range and one sign at a time, in whole hundredths of a degree of magnitude. Take the largest sampled magnitude with onset 55 and smallest with onset 56. If one endpoint is missing, test 0.96° past that side of the sampled range. Repeat with doubled steps if necessary, up to three expansions. Once both are observed, test the midpoint rounded down to the next hundredth. Keep both signs in each round and stop each pair when the width is at most 0.03°. Stop separately on a failed site, movement or a reversal of the measured beat order. The rows in the refinement table are ordered by round. The digit immediately after the initial h indicates the round. A later candidate needs fresh validation cases because the refinement sites were chosen in response to earlier measurements.

## Comparisons

Each recording runs on the reference and the first frozen reflection candidate from T22. The four control rows also run on the previous isolated sim-6 commander, the complete sim-6 provider and the complete sim-6 provider with the candidate products. Controls use g6k0nl, g8k1nl, g11k3nl and g6k0pl. For a given provider the instrumented replay must match its clean peer on every live state, check, view and entry. Record native mismatches against the reference separately from any observer mismatch. The positive marker at tick 30 confirms acceptance by both scripted eligibility checks. The creation timestamp requires agreement between the requested structure's public identity and its corresponding unit creation entry.

Use the baseline T22 field definitions for the tables in each group. The scenario stem is `relay_timing_` plus the row ID. The `range` column records the requested straight-line separation. The `step` column starts at zero. The prediction refers to the first frozen candidate and is independent of the measured creation beat. In `results.tsv`, the provider columns contain creation beats. The first state and exactness fields compare the isolated frozen candidate with the reference. In `runs.tsv`, differences are against the reference for the indicated provider. A dash means absent, no mismatch, no applicable prediction or no run. The `first_sample` and `different_samples` columns concern all public observations from tick 30 through 110. The sample files retain selected events at the T22 offsets. The live reference prefix and scheduled checks appear in `reference.tsv`. The pin files identify the synthetic inputs and recordings. The unmodified reader also checked every T02 registration row.

The [bracket table](brackets.tsv) names the closest sampled reference inputs at 55 and 56. Lower and upper refer to input magnitude. The signed command arguments retain their signs. They are finite observed bounds, with no assumption about the exact crossing, monotonicity between samples or implementation geometry.
