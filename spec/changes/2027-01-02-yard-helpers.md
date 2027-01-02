# T771 · Owner-issued work on Yard

One local ordinary/probe pair, cap 240. Check whether a service order
to a real owner produces observable work on its helpers. Use the T731
Yard input identities, T763 held commanders, seed 9821, normal economy
and pinned 3840 writer and reader. Keep earlier cases unchanged.

## Inputs

At script tick 5 create these army 1 Land units in row order, owner
then target, at terrain height with identity rotation and hold fire.
On the last row create the target only. The first owner serves both targets.

| Owner | X,Z | Allied target | X,Z | Purpose |
| --- | --- | --- | --- | --- |
| UEL0301_engineer | 102,202 | UEB1201 | 94,202 | UEA0003 repair control |
| URL0301_combat | 118,160 | UEB1201 | 126,160 | Cybran helper repair |
| Same UEF owner | — | UEB1101 | 106,202 | UEA0003 reclaim |

Poll ticks 5–238, with orders before each tick's poll. At 80, require
each UEB1201 at 2500 HP, lower it to 2150 and order only its owner to
repair. At 100 clear both owners. At 104 reissue to the original live,
damaged targets. This short gap tests retention before bot disposal.
At 180, if the UEF repair completed and its owner is idle, order that
owner to reclaim its untouched 600 HP UEB1101. Record mass headroom
and actual return. Never change build rates or issue a child command.
Mark an invalid or completed target, missing actor, skipped order or
incomplete outcome explicitly. End at 239.

## Observations and scoring

Reuse T763 orders, work, target identity, health, economy and early
effect observations. Use T419 for the owner-created UEA0003 and T609
for its anchor and the Cybran BuildBots array. Follow live objects
through index changes and ID reuse. Record unit, owner or spawner,
parent, army, guard, queue head and depth, attachment, focus,
reclaim target, own repair/reclaim flags, progress and first/last
work per lifetime. Separate script ticks from native completed beats.

Credit assisted repair only for a child's own repair state and focus
on that lane's target overlapping increasing HP, followed by full
restoration. Credit interruption only on the same lifetime with
productive work, observed stop and renewed productive work. For
reclaim require the child's own reclaim state, identified unit target,
positive progress and removal. Preserve guard-only, detached, absent
and replaced cases separately. Shared work cannot prove the child's
individual contribution or an independently issued command.

On probes compare every live body's world XYZ and WXYZ from Lua XYZW.
Use T609 controls and T419 bindings for exact signed binary32
parent-relative XYZ/WXYZ, scale XYZ once. Sample the UEF owner at
0/3/7/14/16/19/23, Cybran 0/3/12/18/26/28/40, helpers 0/1, UEB1201
root and T763 UEB1101 0/1/7. Keep per-tick world XYZ and forward,
arm heading/pitch in radians, available fractional clocks, holds
and transitions. Record actual callback, beam and emitter selectors
separately. Leave negative selector coordinates and unobserved
rotations unknown. Reject wrong owner, guard without work, reused
ID claimed as uninterrupted lifetime, missing tick or changed sign.
Require ordinary/probe neutrality on both providers before probe
credit. Compare common markers, states, checks, views, ordered entries,
orders and results. Separate absent reports and post-cap differences.

## Scope

T706 already credits repair for UEA0001, UEA0003 and XEA3204. T419
is the owner-pod study. T429 covers beam and projectile paths. T609
observed URA0001O/2O/3O guarding a construction site for this preset.
T763 observed helper repair focus on XRL0403. Neither establishes the
three helpers' own repair state here. Keep the base URA0001 separate
until an ordinary owner spawn is observed. Cybran helper reclaim
callbacks stop work. XEB0104 lacks the service orders and its XEA3204
continued during the allied engineer's stop in T419. UEA0001 first
appeared at 418 after LeftPod in T419. Defer the longer enhancement
and autonomous station cases. No new operation is presumed matched.

## How to read progress on the structure

The first reference run showed zero on both actor progress fields
throughout the UEB1101 reclaim. Preserve those exact observations and
check that each field is present. As in [the interruption study](../reference/fixtures/T416/README.md),
evaluate shared target progress separately from an actor's progress
field. For this structure, require decreasing HP on the same live
target during the helper's own reclaim state, with a matching target
identity. Require the target's reclaim callback followed by removal.
Exclude any later automatic work on another object, even if it starts
immediately. Record this as joint reclaim only. The individual
contribution remains unknown. The same observations cannot pass a
test that requires a positive actor progress value.
