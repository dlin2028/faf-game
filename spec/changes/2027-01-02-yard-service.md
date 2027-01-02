# T763 · Land repair and reclaim on Yard

Exercise the five T706 land service gaps and two positive controls in
one ordinary and one observed match. Use the T731 two-army Yard field
with its pinned 512 terrain and save, seed 9821, standard 3840 settings
and ordinary economic modifiers. This is a local diagnostic. Do not
alter terrain, add props, force build rates or issue another order.
Use the T416 allied UEB1101 repair treatment and the T740 identification
of live boulders. The eligible orders are the T306 common commands,
not the three-command intersection used for T416.

## Inputs

At script tick 5 create the actors in table order on Land with identity
rotation, army 1, hold fire. For each repair lane create its own held
UEB1101 directly after the actor and lower hull HP from 600 to the listed
amount. For reclaim select the single live object at the named placement
by position and the T740 boulder path, 150 HP, 75 mass, no energy and full
fraction. Never assume its entity ID. Use terrain height at each actor
and repair site. Withdraw 320 mass once after setup for all three returns.
Hold both commanders from start. Poll each lane in order on 5 through
238, then mark the end at 239. Compare through completed beat 240.

| Lane | Actor | Actor X,Z | Operation | Target X,Z | Starting HP |
| --- | --- | --- | --- | --- | --- |
| 1 | UAL0105 | 102,202 | repair | 106,202 | 300 |
| 2 | UAL0303 | 80,210 | repair | 84,210 | 300 |
| 3 | URL0107 | 131,224 | repair | 135,224 | 480 |
| 4 | XRL0403 | 118,160 | repair | 126,160 | 300 |
| 5 | UAL0105 | 82.5,223.5 | reclaim | 74.5,223.5 | 150 |
| 6 | UAL0303 | 130.5,176.5 | reclaim | 126.5,176.5 | 150 |
| 7 | XRL0403 | 429.5,288.5 | reclaim | 437.5,288.5 | 150 |

After the poll at 12 issue exactly one direct matching order to each
actor on its own live target. Retain blocked or unsuccessful cases.
Reject changed site, owner, product, duplicate target, unsupported
command, changed timing or a missing poll. Avoid capture and all
other commands. Never credit repair or reclaim from a queue alone.

## Evidence

Keep order, actor and target identity, actual focus and reclaim target,
work flag and progress, HP, prop availability, mass and energy at each
poll. Require repair on the intended entity and increasing HP to 600.
Require reclaim work on the intended prop and removal. Distinguish
instant completion, loss, no work and later activity. Keep the two
UAL0105 controls independent of the five gaps.

Use the probe to capture natural callbacks, effect selectors and exact
positions separately from watches. Sample body XYZ and WXYZ (Lua XYZW),
slot XYZ and forward, contributing parents and action clocks on each
live poll. Use V2 paths, including UAL0303 15, URL0107 12/13, XRL0403
resolved XRL0404 42 and observed helper slots where present. Keep
unavailable activity and local or world rotation evidence explicit.
Compare both reference runs with their original recordings and check
ordinary/probe neutrality on all common events, states, checks, views
and ordered entries before crediting observed activation. Separate
stored reports and tails. Preserve screened facts only in the handoff.

## Completion window

Keep the 240-beat pilot as family `service763Pilot`. URL0107 began
its repair at script 22, and the target had only 583.19781494140625
HP at 238. Extend the same gameplay inputs through 318 with end at 319
and cap 320 as family `service763`. Keep the first command and target
positions fixed. The observed UEB1101 Exhaust01 effect at 62 adds its
parent path 0, 1, 7 to the probe. Capture global beam and emitter
calls from before scenario setup as in T691. Distinguish these calls
from natural GetPosition lookups and the independent pose watches.
Retain any failures of this longer pair and its neutrality separately.

The first extended probe failed at numeric selector −1. Preserve its
failed receipt separately. Forward negative effect selectors unchanged
and mark the source XYZ unavailable instead of attempting a bone lookup.
Keep both pilot scripts and the ordinary long script frozen.
