# T450 · Airborne projectile release over land

Use the [T306 capabilities](../reference/fixtures/T306/capabilities.tsv)
and [mount inventory](../reference/fixtures/T306/weapons.tsv). Select
each base unit with air motion and a projectile mount of category
`Bomb`. Use the category even if a different unit has a weapon called
Bomb. Keep any other categories and variants in the coverage report.
Join T306 zero-based indices to V2 one-based declarations and ordered
rack, muzzle and slot routes. Declare the selected index, runtime
index, label, selector, target and attachment path separately. An
unavailable label or return value cannot establish a birth.

## Plan

Reuse the flat actor laboratory and T338 creation observers. One
aircraft per game, generator seed 450 and the pinned match seed 9821.
Start each army's commander on fire state 1. At 5 create the power
source at (24,16,124) and shooter at (64,25,96), army 1, air layer
for the shooter only, heading 90 degrees about Y. Keep fire at 1.
At 8 add a stationary army 2 UAB0101 at (104,16,96) on land with
fire state 1. At 10 set the aircraft to 2 and issue one targeted
attack. Do not steer it afterwards. End the script at 399 and
compare through completed state 400. Take live target health, dead
and gone observations at 9, 20, 40, 60, 80, 100, 150, 200, 250,
300, 350 and 398. Preserve losses, misses and secondary attacks.

Use `strikePilot` for UEA0103, URA0103, DEA0202 and UAA0304,
covering one outlet, two multi-outlet sequences and a leading
secondary declaration. Use `strikeRest` for the other IDs in
lexical order. Pair each ordinary job with its probe immediately.
Reject a changed placement, time, seed, weapon or route under the
same identity. Keep earlier scripts byte-identical.

## Observations and acceptance

On the probe only, record actual weapon count and each live label
where available. Reuse the T338 bind, before/after and missing-slot
rules. At every script tick from 5 through 398 sample body XYZ,
WXYZ, velocity and layer in simulation units, retaining the distinct
body and parent reads at projectile creation. Protect missing data
and destroyed actors. At launch record target identity and position,
UAB0101 target points 18, 19, 20, 21 and 31 through all contributing
parents when the target is present, the actual queried muzzle
position, and the immediate returned projectile's XYZ, WXYZ and
velocity. Forward the call once without changing its arguments,
result or timing. Keep launches that return no projectile distinct
from unobserved calls. Never infer a hit from a launch or a release
from a coincident position.

Compare original and installed readers with the same engine,
commands, script, layers and replay identity per job. Require
ordinary/probe agreement in live states, views, checks, ordered
entries and common markers per provider. Credit only observed motion,
calls and returns. Require a matching declared rack and selector
and actual target for intended bomb credit. Report the first changed
field, tick, owner, mount and launch inputs. Report all missing
reports, unobserved selectors, held controls, tail differences and
unresolved runtime mappings separately. Test the checkers with an
altered velocity, a reordered binding and a non-neutral probe.
If a path differs isolate a single placement or timing correction
on the same native recording before changing production inputs.

## Target conversion

The reference review identifies an important order of operations.
DEA0202 and UEA0103 can convert an entity target to a ground
position between the outer rack call and inner projectile creation.
Record the optional outer call, selector, current entity and aim
position before forwarding. Mark the inner call with the surrounding
serial, or zero for direct creation. Close the serial on return.
A missing inner entity can be a valid positional release. Keep both
observations. Accept an intended entity only if observed directly
or on that enclosing call with a matching weapon and selector.
The immediate velocity precedes subsequent ballistic control.
