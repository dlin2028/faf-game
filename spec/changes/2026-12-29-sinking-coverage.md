# T408 · Unobserved water death selections

Complete the open action reads from [T401](2026-12-29-contact-coverage.md).
The [selection screen](../reference/fixtures/T408/water-choice.tsv)
covers nineteen water declarations on thirteen actors. All use three
weight-100 blocks. With completion above one half and death animation
enabled, the inclusive integer selection is 0–100 for the first,
101–200 for the second and 201–300 for the third. A prior positive
reader load is a lead. Require the actual path on both arms and both
providers before counting a tested selection.

Use the original T395 planner on the eight windows in order after
the T388 baseline. Use seed 395, eight available scout counts and
thirteen batches. Preserve the ordinary and observer arms and the
original location, sea state and kill tick for each count. The first
window tests the lowest untried count per actor. Recompute eligibility
from the sealed comparisons. Skip any actor whose three water
declarations are already paired. Repeat until no choices remain or
no complete new pair is possible within eight scouts. Rank XSS0201
first by its existing structural differences. Do not alter the
selection function or add missing actions from guesses.

For each new recording, retain reference and candidate read paths,
first differing timer read, state, check and ordered event, observer
neutrality and missing checks. Verify with the installed manifest
on the earlier windows before combining. Keep fresh intervention
comparisons separate. Where any choice remains unobserved after
eight counts, record that limit explicitly before varying another
input. No path is inferred from a sibling opening or from a forced
animation. A completion fraction of one satisfies the gate.

## XSS0201 action 441

Three scouts select the first water death action. On sim-95 the
ordinary and probe match 902 states and 20 checks. Of 199 point
observations, slot 8 at tick 28 and slot 7 at tick 33 differ in
direction. The first unequal field is forward Y on 8. Position and
timer decisions agree. Preserve this distinction in the results.

For this one path use the screened inputs and signed sample words
for Exhaust01 at 7 and Exhaust02 at 8 under root 0. Verify model,
path, parent, scale, rest, phase count 801 and both V2 channel
digests. Retain prior track order, replace matching bindings and
append missing ones by numeric slot. Copy no other channels. Preserve
the existing duration and use normal engine interpolation at
fractional phases. Keep 9 and 10 as controls. Require all 199 points,
the full live span, ordered observations and every report on the
single-file intervention. Revert to the original generated path to
reproduce both differences. Check the other two water choices
separately, since they have distinct motion data.

## Previously loaded variants with new reads

On the two-scout URS0302 and UES0202 runs the live states match.
At tick 11 on URS0302, slot 35 first differs by one float step
in Y. At tick 14 on UES0202, slot 1 first differs in X. Exclude
the unaffected URS0302 slot 29 and leave 35 on its parent chain.
Use three separate comparisons against installed sim-95.

* Add the [direct children](../reference/fixtures/T408/first/water-aux-inputs.tsv)
  in group 279 at 4 and 6 and in 178 at 2 and 16.
* With these retained, apply the barrel transforms in [279](../reference/fixtures/T408/first/mounted-279-inputs.tsv)
  at 10 under 3, 12 under 4 and 14 under 6. Apply
  [178](../reference/fixtures/T408/first/mounted-178-inputs.tsv) slot
  1 under 0. Retain engine aim and spinner control after action
  evaluation. Do not bake a final world pose into the actor.
* When four scouts select XSS0201 group 442, compare slot 5 at
  27, 34, 42 and 54. For an observed mismatch apply only
  [Projectile01](../reference/fixtures/T408/442/xss-442-aux-inputs.tsv)
  under 0. Keep group 441 as an independent path.

Use the same signed validation, prior binding order and ascending
new slots as in the first intervention. Confirm numeric slot, XYZ,
direction, marker order, ordinary states and checks. A consistent
armed callback with an unresolved parent remains an open case.

## Follower pitch and additional sinks

One of the 309 observations across the two ships remains unequal
with direct and mounted channels. At tick 16 URS0302 slot 12 reads
the preceding pitch of 11 relative to its rest transform under 4.
The [preceding local pose](../reference/fixtures/T408/first/driver11-poses.tsv)
comes from phase 41abbf44 at tick 15. Keep the engine's controller
order and add [Back_Turret_Barrel02](../reference/fixtures/T408/first/driver11-inputs.tsv)
to 279 after confirming the same signed transforms, length and
path as above. Test the forward X component of 12 and the other
308 observations. Leave 13 unchanged unless a separate read fails.

The [next window](../reference/fixtures/T408/second/extra-stages.tsv)
exercises Front_Right_Wake at 279/23 and Front_Turret01 at 178/6
under their respective roots. Compare their XYZ and direction with
these two [additional channels](../reference/fixtures/T408/second/extra-inputs.tsv)
applied. Use ascending numeric order across all new entries within
each action. Retest earlier windows for changes to previously exact
reads. Reject an amendment if it displaces an unrelated binding.

## Further selections in the third and fourth batches

After the preceding additions, group 178 has five remaining unequal
points in [batch three](../reference/fixtures/T408/third/choices.tsv).
At tick 11 start with slot 3. Apply the
[four measured channels](../reference/fixtures/T408/third/sampled-178-inputs.tsv)
at 3, 5, 23 and 25. Position 23 is selected twice. The last
point uses 5 before 25. Require the complete chain and the separate
URS0302 control.

In [batch four](../reference/fixtures/T408/fourth/choices.tsv) the
178/6 correction already recovers the reading at 11 under 8 at
tick 18. Retain 8 and 11 as unchanged controls. Add the
[remaining wake](../reference/fixtures/T408/fourth/sampled-178-inputs.tsv)
at slot 22 for the tick 28 selection. For 279 test the
[barrel and muzzle](../reference/fixtures/T408/fourth/sampled-279-inputs.tsv)
at 13 and 20 under 4. Both forward vectors differ at 45 even with
driver 11 in place. Continue using the preceding pitch. Combine
these with the earlier changes in numeric order, validate the
signed samples and check 1,092 then 525 points on the respective
batches, including the previously exact controls. Leave 177
and 280 unchanged after their first positive checks in batch five.

## Extending the exhausted XSS0103 search

The first eight windows leave group 438 unobserved. Extend the
ship planner's maximum to 16. Keep eight as the T408 initial search
limit and as the aircraft limit. For request counts 9 through 16
generate the same first eight scouts in ascending order and put
the new scouts on the next row at Y 16, Z 80, starting at X 96 and
advancing by 16. Leave ship Z on its existing four-position cycle
164, 156, 176, 192. Keep the same seed, heading, kill tick and
order. Verify all actors are on Land in both streams. Reject invalid
counts, a displaced scout and a repeated identity. Recheck the
original script digests for counts one through eight. Continue one
paired trial at a time for the first eligible count until both
providers actually open 438 or the new window is exhausted. Count
an ineligible reading as a gap and preserve exhausted attempts.
