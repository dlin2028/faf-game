# T448 · First stride after construction

[T447](2026-12-30-activation-contact.md) found an early footfall
in a six-player match. In that recording replacing just one
contact chain (6,15,22,40) also recovers all 389 checks and
six timed outcomes. Test whether a constructed URL0402 can
reproduce the contact independently. Direct creation does not
exercise group 265. A walking-only case cannot pass activation
coverage.

## Cases

Use the flat paired laboratory, match seed 9821, generator seed
448, ordinary then probe. Start with `plantPilot` and base
ID `plant-448-north`. Use script ticks, poses in XYZ WXYZ
and map units. End at 999 and compare through completed state
1000. Keep each first attempt, failures and all reader tails.

* At 5 give army 1 storage then resources for 100,000 mass and
  1,000,000 energy. Hold commander fire on both sides. Place
  eight army 1 URL0301 engineers around (112.5,16,112.5),
  first at (0,−7), then clockwise at (5,−5), (7,0), (5,5),
  (0,7), (−5,5), (−7,0), (−5,−5) horizontal offsets.
* At 10 check the build capability and site. Issue one mobile
  construction order for URL0402 to the first engineer. At
  12 order the others to guard that engineer. Observe the
  actual unit and site, progress and completion. Never change
  work progress, build rate or action playback.
* At the first observed fraction at least 0.90 create an army
  1 UEL0101 at the actual center plus (−1.4,0,2). Kill it
  normally at that tick. Check the nearby reclaimable count
  in the rectangle ±1 horizontally around the intended
  location from before creation through removal. Distinguish
  no wreck, proximity, ordinary reclaim and a verified damage
  event. No expected removal time is a success condition.
* At the first observed completion command the walker 32 units
  toward increasing Z. Hold its fire. Do not change heading or
  position directly. Require actual travel to credit movement.
  Record the existence of all callbacks separately.

## Probes

On the probe arm only, forward the URL0402 collision callback
unchanged. Record its slot, supplied contact coordinates and
actual queried socket position and terrain at that point. Read
body XYZ WXYZ and numeric slots 0, 4–9, 13–18, 20–25 and 38–43
in that order with forward vectors and terrain height. Sample
from 0.95 completion through 60 ticks after the move order.
Keep the selector identity separate from the resolved number.
The callback and a later pose in the same tick need not agree.
Keep the signed activation and walking samples and controller
order in the T447 specification. Do not use static rest as a
substitute for the final contact location.

Report exact first unequal event, state, entry and check. Compare
each pair through the inclusive limit and require ordinary/probe
neutrality. Credit only measured calls, actual loads and observed
contact. Preserve blocked conditions and untouched negative cases.
Vary obstacle position or move timing only with a separately named
plan, holding all other inputs fixed.

## Sustained construction

The original ordinary run starts the correct structure at 13 but is
still below 19 percent at 998. Retain it as the unfunded extension
control. To isolate continued resource supply, use `plantFunded`
with base ID `plant-448-funded`. From tick 10 through 990 at
intervals of 10 read the stored amount, income and requested rate
for mass then energy. Immediately after each sample grant 1,000
mass and 10,000 energy. Keep every other command and threshold.
Leave builders, the issued construction command and the actual
completion time under the simulation's control.
