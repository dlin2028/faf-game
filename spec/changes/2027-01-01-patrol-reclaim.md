# T740 · Patrol past a reclaimable obstacle

Use the [T731 terrain and save](2027-01-01-generated-yard.md), seed
9821 and the two controlled armies. Use FAF 3840, no rush disabled,
normal resource modifiers. Compare six scripts. For each order use
an ordinary recording and a probe with the same commands, entities,
resources and timing. Compare through completed beat 240. Stop
sampling at 238 and mark the end at 239.

## Starting conditions

Select the single live boulder in X 73–76, Z 222–225. Require
`/env/redrocks/props/boulder01_prop.bp`, position (74.5, 36.9765625, 223.5),
75 mass, zero energy and 150 hit points. Terrain placement 2203 and the
earlier T602 entity number identify a lead. Record the current entity
instead of hardcoding a number or creating a substitute. Reject a
missing, ambiguous or incorrectly valued candidate.

Spawn army 1 UAL0105 on Land with identity rotation at
(82.5, 36.9453125, 223.5) on script tick 5. Hold fire. Withdraw 185 mass
from army 1 at that tick, leaving the ordinary energy supply intact.
At order time verify spare capacity at least 75 and stored mass ratio at
most 0.75. Record actual stored values and income. Other rocks can be in
range. Check which object the engineer acts on. Do not silently replace
the expected object when an alternative is chosen.

## Three distinct commands

After polling on tick 12, issue exactly one Move or Patrol to
(70.5, 36.98046875, 223.5), or Reclaim on the identified boulder. Do
not issue a return order or simulate patrol using a sequence of moves.
The route crosses the obstacle. A move without reclaim and explicit
reclaim give negative and positive controls for automatic action.
Capture the command, motion, reversal or stop, first work tick, target,
resource change, removal, end of work and any subsequent target. Verify
patrol's return leg and automatic reclaim separately. If either is
absent, retain the measured outcome and report that coverage as open.

## Evidence and acceptance

Both versions track the actual command, engineer motion and body
position, target lifetime and mass balance. In the probe record the
relevant clocks, direction, command state, guard or work target, contacts,
probe reads and actual calls separately. Include root and emitter, their
parents, body and local XYZ WXYZ and observed slot XYZ and forward
through transitions, with any unobserved rotations explicit. Preserve
natural random order without introducing a draw. Keep gameplay outcomes
distinct from watched attachment measurements.

For each script pin the map files, settings, script, mounts and recording.
Compare original and sim-132 states, views, checks, entries and ordered
events. Verify that probes leave the common stream unchanged. Report the
first unequal tick, entity, operation, input and field. Keep post-cap
differences and missing reports separate. Expose patrol as a distinct
command in the evidence. Do not award a reclaim from a move or an
unrelated mass change. Reject swapped orders, wrong prop, absent polls
and fabricated reversals. Retain negative controls and blocked results.

## Command and point inventory

Count Patrol separately for the 294 IDs whose enabled command list
contains RULEUCC_Patrol. A declared or disabled option alone cannot
count. Retain 675 roster IDs. Record the observed map prop under its
own path, field, position and numeric root in a separate coverage
table. Keep unit slots and owners independent of props. A mismatch
in prop orientation is a diagnostic difference even if body position,
command and resources agree. Reject an unknown prop, slot, missing
root, wrong position or unexpected scenario. The earlier inventory
cannot index this prop in the unit roster and stops after writing
the trial report. Recompare from the original batch and require an
identical report before accepting the additional coverage.

## Reading the earlier operation tables

The [injury planner](2026-12-30-uncovered-land.md) consumes complete
675-row operation tables. Tables produced before this change have no
patrol token in any of the four state columns. For those tables only,
classify Patrol as untested for each eligible ID in memory. Keep the
digest of the supplied bytes. Never infer an observation from an
omission. As soon as a table reports Patrol anywhere, require all 294
eligible rows to include it exactly once. Reject mixed tables, tokens
on ineligible IDs and any other partition error. Confirm that the
earlier T461 table and a full table with all Patrol operations
untested produce the same T469 selection and command streams.
