# T21 · Child entity behavior on a new field

T20 identifies a simulation effect of the four civilian providers
`uac1401`, `uec1401`, `urc1401` and `uac1901` by isolated substitution.
For each, T02 reports a parent request by unit ID in uppercase, resolving
to 0. The first changed records are updates of separate child entities.
This series tests those functional consequences in isolation.

Use a new test scenario on the project's flat Relay Plain terrain. Set up
two human players as in T11, no AI, seed 4165 and no human orders. Keep
the commanders away from the measurement. Create the buildings under
test on level dry ground at known trial positions. Check placement
success and avoid overlaps. Use two positions and several headings per
type. Reserve another position and heading for validation. Never look
up arbitrary slots, original model transforms, geometry or map placements.

1. Measure a clean prefix through at least 30 for each side. Before using
   a position as a calibration target, compare the reference to the same
   scene under a control substituting only the new single building model.
   Record the first differing state, view and scheduled check. Prefer an
   interval through 60 so the first later scheduled check is present.
2. Use the public simulation interface to track a separate script entity
   attached to the measured parent selector, or an existing child if the
   public interface exposes it. Sample only the child's published world
   position and orientation after the first update, at rest, and after a
   change of heading if supported. Include the test input pose. This is
   a world-space behavior like T09. Do not call a bone pose getter or
   study the selected model. If an added witness changes the setup, record
   this as a separate experiment. Verify that measuring the witness does
   not change its ordinary run's published results.
3. Log the newly chosen inputs, observed child behavior, unit and selector,
   entity and update beats, provider label, first differences and comparison
   scope. Retain the identity of recordings and scripts. Do not report
   inferred source coordinates or recovered hierarchies. If the difference
   cannot be reproduced in a synthetic scene, report the negative result.
4. After an independent design, test both the new situations and the 13
   T02 cases with different checks. Include prior successes as controls.
   A correction must use the same rules across all fields, positions,
   headings and beats. Passing a selected query cannot imply full parity.
