# T694 · Beam requests during release

Keep the [T691 experiment](2027-01-01-release-construction.md) unchanged.
Use its measured endpoints as controls. Change only the delay from the
first detachment to the build command. Issue on D+3, D+5 or D+7. Name
the cases releasebuild-694-d3, d5 and d7 with the same -a ordinary and
-p diagnostic suffixes. Pin the six generated scripts and record each
case separately with seed 9821 on the same Syrtis field. Never install
a diagnostic layer on the reference.

The two earlier effect calls occurred three script ticks after each
order. Under that hypothesis the three new delays select times around
the first, middle and last moving samples. Measure the clock at the
actual call. Do not infer it from the nearest tick. An advancing release
requires the 17-frame action with fraction strictly between zero and
one, plus increasing elapsed time across neighboring samples. Keep the
reported rate, fraction, elapsed seconds and evaluated frame separate.
Distinguish an interior sample from an interpolated noninteger frame.

At each request record the actual caller, selector, world XYZ, tick,
operation and ordinal in the observed stream. Associate each build
request with its prior effects entry by sequence and actor. Verify the
target of each beam. Record exact local and world XYZ and WXYZ for
the contributing chain, before and after arm aiming, at the observed
phases. Label computed and inferred quantities. A request does not
establish an attached native beam or a gameplay difference.

Apply the comparisons and time limits of T691 and the interventions
from [T692](2027-01-01-release-controls.md). Compare ordinary and
diagnostic results independently, including the first position change
and first state difference if present. Reject mismatched identities,
timings, order, missing linkage, altered clock or missing reports.
Do not count completion outside the recorded window or an endpoint
as a moving request. Keep late traffic separate from live coverage.
