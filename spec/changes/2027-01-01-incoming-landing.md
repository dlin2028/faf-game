# T663 · Incoming fire during commander release

## Schedule

Use the pinned [Syrtis field](2027-01-01-storm-replacement.md),
AREA_1 and seed 9821. Adapt the [load and drop procedure](../../tools/differential/RIDE.md).
Compare an enemy enabled before landing with the same enemy held
until after landing. Use two ordinary recordings and two observations
for each tested rider. First use XSL0001. Repeat with UEL0001 for a
separate head target. Preserve the identities and commands of each
pair. Record actual arrival and firing times. Do not infer them from
the earlier flat test.

Hold both starting commanders. At script tick 5 give army two storage
and stocks of 30,000 mass and 3,000,000 energy. Create three units on
hold fire in the following order. Pass identity XYZW (0,0,0,1).
Map elevations here are raw generator samples times 1/128.

| Army | Unit | X | Y | Z | Layer |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | URA0104 | 274 | 45.890625 | 170 | Air |
| 1 | Commander under test | 274 | 36.90625 | 174 | Land |
| 2 | URL0001 | 322 | 36.9765625 | 170 | Land |

At 10 issue transport load for the rider. Set URL0001 build rate to
10,000 for this diagnostic and issue the normal MicrowaveLaserGenerator
enhancement task at 12. Check actual installation and work progress.
At 200 unload at (322,36.9140625,186). Change only the enemy fire state
to 2 at 225 in the early case and 305 in the delayed case. Do not
force a target. Observe actual targeting including a possible shot
against the empty carrier. Keep all health changes, cargo, seating,
attachment and detachment callbacks in both arms. Record the last
snapshot at 379. Stop at beat 380.

## Reads and tests

Use the [target bindings](../v2/attachments/controls.tsv), weapon paths
and [beam method](../reference/fixtures/T338/method.md). Numeric
ordinals and actual selections are separate observations. The XSL0001
declared order is an absent Head, then 8,7,3,2,4. Observe slots
0,1,2,3,4,7,8, including the parents. UEL0001 uses 4,6,5,1,3,2.
Keep parents 0 and 1. Do not add a Head to XSL0001. Keep the absent
selector distinct from slot 0. Read GetPositionXYZ(-1) separately for
the missing selector. A blip can offset the gun target. Do not match
across calls or assume target offsets are zero. Preserve the independently measured
rest and moving controls for the assembly used with each rider.

Sample after creation, at attach and detach callbacks, before unload,
at every tick from 220 through 378, at enemy projectile creation
and beam transitions, and on damage. Record body XYZ and WXYZ
(reorder Lua XYZW), transport clock seconds, duration, fraction and
signed playback rate when readable. For each path record XYZ and
positive-Z direction. Direction does not establish the other rotation
axes. Keep callback order and distinguish script ticks from completed
states and held clocks from signed travel.

On URL0001, mount one is a dummy. Observe RightRipper on two with path
0,2,10,15,22. Observe MLG on six with path 0,2,7. Read both current
target entity and XYZ, gun aim, muzzle and ancestor positions, actual
projectile birth XYZ, WXYZ, velocity and goal, beam start, enabled
state, endpoints and impact. Check the actual recipient and damage
against health. Never classify a target from the nearest slot. Report
all exact XYZ matches for each query including empty and ambiguous
sets. A test confined to one shot or one phase cannot settle other
choices. Keep failed activation, missing shots and other recipients
visible.

Compare both native readers through the cap, ordered marker streams,
computed and stored checks, outcomes and residual rows separately.
For any difference isolate the first field, phase, ancestry and
actual user of the value. Repeat against an independent ordinary
control before attributing a simulation difference. Compare controlled
changes of relevant channels to the same recordings. Reject probe
coverage when the ordinary and observed streams differ. Include a
wrong slot, different launch target and altered beam or damage result
as negative checks.

## Controlled variants

Use only screened local channels on the measured target chains. For
groups 403 and 404 replace tracks at slots 2 and 4 and append 7.
For 149 and 150 replace 2 and 3 and append 4. A leg-only trial changes
the existing bindings. A second trial adds only the missing track.
The full trial does both. For a temporal control apply the full trial
to just the release clip. Keep the unused bindings and all other
channels in their existing order. Retain the missing 403 slot 1 track
as absent. Use the existing independent clip writer with the original
frame count and duration of the corresponding generated clip.

Decode the measured components as signed binary32 words. A single word
applies to every sample. Otherwise require exactly one comma-separated
word per sample. Assemble local XYZ followed by WXYZ without scaling or
normalization. Verify the little-endian frame-major digest at every
changed slot and every untouched sample at other slots. Reuse the
installed parent and rest controls. Reject a different parent, edition
digest, track index or duplicate binding. Compare controls against a
fresh read of the unchanged installation first. Do not equate a probe
position difference alone with a simulation divergence.
