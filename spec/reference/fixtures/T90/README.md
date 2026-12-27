# T90 · Does a held key leave the slider in control?

Read the [clock revision](clock/DESIGN.md) and the
[measured results](review.md) with the original plan below.
The first clock failed. Use [the revised procedure](clock/RUN.md)
and its pinned [base inputs](clock/BASE.md) to reproduce the study.

The [T88 experiments](../T88/findings.md) kept the binding and changed
samples. None restored a live match. The [T06 queries](../T06/model-queries.tsv)
on final1 identify a stronger test for E and F than for D. UES0401
uses a slider on slot 0, the [E and F track slot](../T87/README.md#proposed-t88-comparison).
The recorded UEL0401 slider uses Build_Attachpoint at 76.
Both actors have attachment and
position consumers for ExternalFactoryPoint. These calls establish
neither simultaneous activity nor precedence. [T76](../T76/interventions-files.tsv)
identifies both active models as FAF inputs. Leave their data untouched.

## Source prediction

Use [the pinned scfa-re revision](../../../GOAL.md) under `src/moho`.
Paths below refer to `animation` unless stated otherwise.

* The animator binds by exact name and starts in relative mode. See
  `CAnimationManipulator.cpp` lines 1126 to 1155, 1360 to 1419,
  1445 to 1486 and 1688 to 1716. With identity rotations,
  translations along X and unit scale, write
  `current + (key - rest)`. Overwrite mode writes `key`. An omitted
  target gets no write. A held identity cancels a nonzero rest
  offset in relative mode but preserves an earlier slider offset.
* `IAniManipulator.cpp` lines 323 to 355 and `CAniActor.cpp` lines
  604 to 650 apply enabled manipulators in ascending precedence.
  `CSlideManipulator.cpp` lines 402 to 470 add the slider displacement.
  A later slider survives either mode.
* A masked track still has a binding. The Lua call
  `anim:SetBoneEnabled('tap',false,true)` masks just tap at this
  revision. See `CAnimationManipulator.cpp` lines 965 to 982 and
  1722 to 1752. Avoid `Unit:EnableManipulators`. It changes watch flags
  checked by the slider, while clip sampling checks a separate mask.
  See `unit/core/UnitLuaSetters.cpp` lines 368 to 389 and
  `CAniActor.cpp` lines 951 to 976. A mask also leaves the clip
  subject to `KillManipulators` by index, unlike an omitted target.
  See lines 193 to 210 and 1002 to 1009. Exclude that call here.

## Smallest discriminating fixture

Use only authored data. Give an identity root three leaf children
`tap`, `aux` and `cue`. All rotations are identity. Only tap has a
nonzero rest translation, R along X. Use unit scale and a stationary,
unturned owner at X = 64. Create a slider on tap with goal (S,0,0),
speed -1 and precedence 1. Set the animator precedence to 2.

Use [version 5](../../../forms/README.md#clip), two frames, one second,
two tracks, and identity rotations. Set every translation component
except X to zero. The second track, cue, moves from 0 to 8 in every
trial. The first track binds as follows.

| Trial | Name | X keys | Effect on tap |
| --- | --- | --- | --- |
| U | aux | 0, 0 | No binding |
| H | tap | 0, 0 | Held identity |
| A | tap | 0, 2 | Active |
| M | tap | 0, 2 | A with tap masked |

U and H differ only in the three name bytes. Aux has no descendants
or consumers. M uses A's exact bytes. Reject unknown or duplicate names,
missing keys and zero tracks under the [model contract](../../models.md#sca-layout).

Call `CreateAnimator(owner,false)`, play once without looping and set
rate 5 before the first update. Use `SetOverwriteMode(true)` only in
the overwrite trials. Expect times 0.5 and 1 seconds,
completion false then true and cue X of 4 then 8. Read tap X relative
to owner X at those two updates, in world units. Each pair is exact
in binary32. Use fresh owners per trial.

| R | S | Mode | U | H | A | M |
| ---: | ---: | --- | --- | --- | --- | --- |
| 2 | 4 | Relative | 6,6 | 4,4 | 5,6 | 6,6 |
| 2 | 4 | Overwrite | 6,6 | 0,0 | 1,2 | 6,6 |
| 0 | 4 | Relative | 4,4 | 4,4 | 5,6 | 4,4 |
| 2 | 0 | Relative | 2,2 | 0,0 | 1,2 | 2,2 |
| 0 | 0 | Relative | 0,0 | 0,0 | 1,2 | 0,0 |

First compare U, H and A on the first row. Equal U and H would
support skipping an identity key. H at zero would support replacement.
Only the first update separates A and U. For an independent check,
move the slider to precedence 3 on the second row. Predict the first
row instead. On the original second row, `SetDisableOnSignal(true)`
leaves every tap at 6 and cue at 0 on update two. Completion still
fires. See `CAnimationManipulator.cpp` lines 1239 to 1298, 1371 to 1377
and 1675 to 1685. Holding a key requires no change to rate or time.

## Proposed attachment and release check

During a later synthetic run use H on the second row. Attach two
inert children with identity bone 0 via `AttachBoneTo(0,owner,'tap')`.
Read the owner's tap with `GetPositionXYZ('tap')` and child origins
with `GetPositionXYZ()`. After two full updates beyond completion
require both children at tap X of 0 relative to the owner.
Detach one with `DetachFrom(true)` and require success.
Mask tap and leave the slider active. Expect tap
and the attached child at 6 and the released child at 0. Require
`GetParent()` to return the owner for the attached child and the
released child itself for the other. Preserve the first differing update.
Child following uses a pending transform, so compare settled positions
after two further full updates and record the intervening observations.
See `entity/EntityLuaFunctions.cpp` lines 1420 to 1496 and 2171 to 2199,
`entity/Entity.cpp` lines 1786 to 1794 and 1899 to 1912 and
`sim/SimLuaFunctions.cpp` lines 2402 to 2433.

Stop on invalid selectors, lost playback, changed timing, unexpected
motion, a new fault or any failed control. Reserve S = -3 for an
independent run after the first comparison. With R = 2 and relative
playback, predict U and M at -1, H at -3 and A at -2 then -1.

Run `node --test binding.test.mjs` here to verify the synthetic
encoding and scalar predictions. The test uses the project's
[independent encoder](../../../forms/reproduction/reproduce.mjs).
The separate [native study](review.md) tests the clock, controller,
attachment and release. No original data or production change is required.
