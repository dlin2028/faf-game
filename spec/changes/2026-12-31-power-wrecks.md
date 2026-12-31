# T564 · Destruction of power structures and wreck transfer

Investigate the seven points that differed only when polled in
[T562](2026-12-31-power-production.md). Use the existing injury
generator, Actor Lab flat, seed 9821, two commanders on hold
fire and default sandbox. Keep the previous cases and their
scripts unchanged.

## Input

Spawn completed land structures for army 1 at tick 5, Y 16,
Z 84 and X 64, 104, 144, 184 in this order. Use the identity
body rotation. The following paths include numeric root 0.

| ID | Slots | First damage | Lethal request |
| --- | --- | ---: | ---: |
| URB1201 | 0–2 | 20 | 55 |
| XSB1101 | 0–1 | 23 | 58 |
| XSB1201 | 0–1 | 26 | 61 |
| XSB1301 | 0–4 | 29 | 64 |

Use the opposing commander as source. Apply normal damage at
the current owner position. First take 60 percent of maximum HP,
rounded down. Then take the surviving HP plus one. Record each
actual result and next tick, first missing tick and final local
prop census at 238. End at 239 with inclusive cap 240. Reject a
skipped hit as evidence of damage or wreck creation.

## Transfer

Run ordinary and observed arms. Keep the existing injury
observations, including body and each requested position,
direction, health and animation clock. In the probe observe
the unit's CreateWreckage and CreateWreckageProp calls and
their returned entity IDs. Intercept the engine's TryCopyPose
at the global entry point, associating source unit with destination
prop before effects. Record the world-copy flag and boolean
return independently. A true return can queue a later copy.

Record both entities before and immediately after the operation.
Observe each actual CreateEmitterAtBone request on a matched
prop by ID. Resample the prop at ticks one and two after the
request, without adding any waits to the command timeline.
Record body XYZ and WXYZ, numeric slot XYZ and forward direction,
point count and unavailable reads explicitly. Preserve every
return value and the order of the original calls. Never use
an emitter choice to generate another random draw. Keep copy
acceptance, actual changes in pose, prop emission and unit
controller playback separate. No creation diagnostic may replace
a real wreck.

Validate a neutral pair, all ordinary inputs, scheduled checks,
ordered Sync and markers. Reject missing callback attribution
or a wrong prop ID. Count separately any difference confined to
sampling with no read, a changed consumed point and a change in
the ordinary stream. Measure activated animation parents and
local keys, including holds and intermediate samples. Do not
infer a clip run from a file access alone.
