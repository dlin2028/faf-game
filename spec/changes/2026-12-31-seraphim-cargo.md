# T516 · XSL0104 lost over water

Extend the [T422 experiment](2026-12-29-cargo-water.md) using its
XSL0104 rider, URA0104 carrier, flat Actor Lab map, match seed 9821, prelude family 422, start
coordinates, orders, tick 250 carrier loss, observation script and
beat 500 cap. Keep the ordinary and observed runs paired. The two
existing counts [zero](../reference/fixtures/T422/land/reads.tsv)
and [one](../reference/fixtures/T422/seek/reads.tsv) selected group
413. Use their untouched recordings as controls.

## New inputs

Group 411 has 53 frames. Groups 412 and 413 both have 66 frames.
Do not use duration to infer the loaded clip. Check actual reads
from both providers. Start with two and three preceding scout losses
in `cargoSeraphim`. If an action remains unobserved try four, five,
six, seven and eight with `cargoSeraphim4` through `cargoSeraphim8`
in sequence. Reuse the existing prelude generator. Stop after both
additional actions are exercised, or at this experiment's bound.
Do not request a particular action from the simulation.

## Evidence

Check the seat, cargo ownership, water depth, detachment and death
before interpreting the timer. Capture each queried slot and parent
path, including the slots selected during random draws. Preserve
signed local XYZ and WXYZ before and after the held fold and
subsequent animation, exact scale, phase, rotation convention, world
XYZ and forward at the consumer. Distinguish a script tick from the
completed frame. Record the waterline comparison, timer result,
random cursor, branch and removal where observable. Mark missing
observations explicitly.

Compare the installed sim-109 provider against the reference. Separate
structural misses from measured differences in the marker sequence
and in the ordinary live stream. Record the first differing operation,
inputs, state and scheduled check. Verify equal commands, seed,
reference identity and observer neutrality. Track tails, data access
failures and absent reports separately. Use only loaded contributors
in any proposed intervention. Require the unchanged controls and
ordinary and observed replays before advancing a correction.

## Isolate the helper and the timer

On both sim-108 and sim-109, with two prior scouts lost, the first
control difference is the root at script tick 265. The sinking helper
is created at slot 0 at 267 before the first differing completed
state at beat 274. Compare the exact birth XYZ and signed WXYZ,
subsequent attachment to the helper, first displaced body at script
tick 275, and removal at 441. Keep the helper distinct from the
first timer call at slot 15. At all four offset-bearing calls the
water side and subsequent random draws agree on this recording.
The three-scout case first differs at tick 265 in the forward X of
slot 6 with no measured live divergence.

Use the signed binary32 contributions from screened slot reads.
Interpret frame indices at `f32(seconds × f32((N−1) / duration))`.
For 412 the factor is 29.999998092651367. Preserve the held fold
before death. Use the model binding name even for the numeric root.
Replace an existing track in place and append missing tracks in
ascending numeric slot order. Retain unrelated tracks and clip timing.

1. Replace only the root of group 412. Check whether the helper pose,
   body trajectory, removal, live states and checks recover in the
   two-scout pair. Keep three scouts as the disjoint control.
2. Retain the root change and add 1, 3, 6, 8, 11, 15 and 18 on 412,
   and 4, 6, 11 and 18 on 411. Check every watched control and every
   timer call. Leave matching torso and turret channels alone on 411.
3. Check the held fold separately. Group 414 differs at 3, 4, 8 and
   15. Include those contributions only if a simulation reading
   requires them. Recheck the original zero and one prelude controls,
   all three loaded death choices and the observed landings. Keep
   any uncertainty before full attachment separate.

Reject an intervention if the digest of any other action changes,
a pair loses common behavior, or an observed helper, scheduled check
or previously matching state regresses.
