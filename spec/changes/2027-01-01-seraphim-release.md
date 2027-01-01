# T699 · Seraphim construction at transport release

Extend the [release trials](2027-01-01-moving-release.md) to the
base XSL0301. Its two transport actions have differences along
both leg chains and the path to the build tool. A static difference
or a file read does not establish an effect on gameplay.

## Inputs and order

Keep the [T691](2027-01-01-release-construction.md) Neroxis field,
seed, resources, units other than the rider and product, placement,
transport orders, script clock and stop condition. Load XSL0301
into URA0104 and order XSB1101 at (328, 36.875, 186) relative to
the same observed detachment D. Start with D+3. Compare an adjacent
boundary such as D+1. Record the chosen delays before playback.
For each delay generate an ordinary case and a probe. The family is
`releaseSeraphim`. Use `releasebuild-699-dN-a` and
`releasebuild-699-dN-p` with the integer delay N. Keep prior case
scripts byte identical. Reject another unit, site, payload or delay.

Preserve T691 event fields and order. Record workload, focus, cost,
progress and completion even if no visual effect is requested. In
the probe, start regular observations at script tick 30. Observe the
same callbacks, with an additional sample immediately before each
request on Left_Exhaust or Right_Exhaust. Mark this callback
`landing`. Use slot order 0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 13, 16, 17.
Check one clock and exactly one position and forward vector per
slot after each body pose. Do not treat an exhaust as a foot or
infer a collision from an effect request.

## Simulation consumers

* Follow body, slots 1 and 2, left arm 5 and muzzle 13. Distinguish
  the declared source from the actual emitter and beam requests.
  Check the origin, target entity, target selector and sequence.
  Count only observed calls. Match builder heading and pitch.
* Follow slots 3 and 4 through 8 and 9 to feet 10 and 11. Separate
  collision-watch declarations from observed contact decisions.
  Resolve exhaust selectors 16 and 17 along their own parent paths.
* Record the local XYZ and WXYZ of relevant inputs and the parent
  order. Use groups 424 and 425 and the measured animation times,
  including holds and transitions. Distinguish Lua XYZW from WXYZ,
  actual clock travel from displayed rate, requested order tick
  from the first use and script sampling from completed state.
  Preserve exact scalar values and label reconstructed orientation
  separately from measured position and forward direction.

Compare the first different operation and all scheduled checks,
states, ordered events and outcomes on installed sim-130. If there
is a difference, isolate the responsible controls in a separate
diagnostic installation and rerun both variants. Keep shared faults,
unobserved events, shutdown output and missing reports separate.
Test swapped feet, a missing or late request, a different build
product and a shifted clock. Qualify simulation behavior separately
from attachment readings. No change to visual design follows from
these measurements.
