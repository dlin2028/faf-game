# T113. Test new actors, cargo and moving muzzle effects

This local FAF 3840 experiment tests the [seven sim-34 bindings](../../../changes/2026-12-27-creation-bindings.md).
Keep creation, transport, induced effects, autonomous fire, damage and
death as separate results. [T110](../T110/method.md) tests old recordings.
[T111](../T111/method.md) tests full games. Neither supplies a missing
event here.

## Fix the inputs

Use [T110's identities and isolation](../T110/method.md#admit-the-inputs)
and the [ordinary server](../../../reproduction/pins.json). Freeze this
method, ordered cases, script variants and receipts before observing
results. Hash each input before and after use. Run sim-33 first and
sim-34 second for each case. Start a fresh server, field and profile
per case and edition. Keep all trials local, silent and listener-free.

Follow the [T06 terrain, descriptor and save recipe](../T06/build-inputs.mjs) with
stem `/maps/actor_lab.v0001/actor_lab`, two starts at (32,32) and
(224,32), and no extra markers. The land surface is 16. Water starts
at Z 144 with surface 12 and bed 4. Use [T11's two local human seats](../T11/README.md#prepare-a-new-exercise),
factions 3 and 1, teams 2 and 3, source 0, seed 9821 and default
options except `Victory='sandbox'`. Mount the nine pinned packages,
the four test map files at root, then independent content. Retain
the normal hooks, empty protocols and all 5,334 registrations.
No other script, mod, model, clip, profile or installation supplies data.

Use only a scenario script. Initialize armies as in [T11](../T11/orders.lua).
Leave both commanders at home on fire state `'1'`. Fork one task at
start. Use [T90's measured clock](../T90/review.md#clock-and-admission).
`WaitTicks(5)` must resume at 5. Create the listed actors in order
at 5, then use `WaitTicks(4)` to reach 8. Use `WaitTicks(1)` thereafter.
Sample each tick from 8 through cap minus two, before that tick's actions.
Use speed 10, default lead and an explicit stop beat. No capped run
establishes a match end.

Call `CreateUnit(id,army,x,y,z,0,0,0,1,layer)` with lowercase IDs.
Use army 1 unless stated. Default sites in world XYZ are URA0104 at
(112,25,80) Air, URS0201 at (112,12,160) Water and XEA0306 at
(112,26,80) Air. Hold fire on birth. Check the [unit and layer](../T06/actors.tsv),
completion, live health, owner, unique entity ID, active model and bone
count. Record requested and actual positions separately. Reject a
substitute, duplicate actor or missing birth.

Log case, tick from `GetGameTick()`, sequence within tick, event, unit ID,
decimal unsigned entity ID and values. Keep callbacks in arrival order.
Use [T96's precision row and pose order](../T96/observe.lua), WXYZ for
logged orientations, `%.9g` for numbers and exact binary32 comparisons
apart from signed zero. Record absent values explicitly. Never query
a destroyed unit. Record its disappearance against the saved ID.

## Creation and transport

1. Use cap 32. Create URA0104, URS0201 and XEA0306 in order. For this
   case alone place XEA0306 at X 144. Add URB0101 and UEB0101 on land
   at (64,16,48) and (176,16,48). At birth call `IsValidBone` on
   [T104's strings](../T104/plan.tsv) once in row order for that unit.
   Require the [five controls](../T104/controls.tsv),
   including both `Floatation` misses. Expect seven false results on
   sim-33 and seven true results at the [specified slots](../T104/results.tsv)
   on sim-34. Check `GetBoneName(index)` against the old `Lug` label
   or new name. Never query a missing point by name.
2. For URA0104 then XEA0306 use cap 420. Spawn one transport, then
   UEL0105 S at (112,16,84), UEL0202 F at (124,16,80) and UEL0202 N
   at (104,16,80), all Land. Check every hook by name and physical
   slot against the [project joints](../../../forms/sim-34/changes.jsonl).
   At 8 call `IssueTransportLoad({S,F,N},owner)`. Repeat on fresh actors
   changing only the submitted list to `{N,F,S}`. At 200 call
   `IssueTransportUnload({owner},{160,16,96})` in both cases.
3. Register `AddOnTransportAttachCallback` and `AddOnTransportDetachCallback`
   at birth. Log transport ID, exact hook name and passenger ID.
   Sample `GetCargo()`, passenger `GetParent()`, layers and positions
   each tick. Preserve enumeration order, but check cargo as a set.
   The load command returns no success flag. Require three distinct
   live attachments before unloading, a loaded displacement, matching
   detachments and empty cargo. Expect all three passengers alive,
   on land, self-parented and closer to the destination than at birth.
   Keep the first and last tick of each state.

Predict the same allocations for both lists. The pinned engine ranks
the two medium units ahead of S by decreasing density times volume.
It breaks their tie by increasing squared distance. Verify N remains
nearer at pickup. Scan physical slots within class. Each medium reserves
the two nearest small hooks. Skip any reservation that overlaps one
already taken. Expect N on 3 and F on 22 for URA0104 or 5 for XEA0306.
Expect S on the first unreserved small hook. Compute squared distances
from the scaled hook points in the carrier frame. Round each operation
to binary32 and retain physical order for tied distances among the
twelve small hooks. Log ties. Exclude conflicted or unresolved slots.
The [URA0104 medium drawing order](../../../changes/2026-12-26-effect-names.md#transport)
differs from physical order 3, 22, 23, 25. Allocation, attachment
callbacks, cargo enumeration and unloading each have their own order.
Compare every order on replay and between editions. A callback alone
cannot prove carriage.

## Move one barrel at a time

Use one XEA0306, no target and cap 80. For each row use the live
`GetWeaponByLabel` result and the first entry of
`weapon:GetBlueprint().RackBones[1].MuzzleBones`. Check its spelling
against T104. The weapon labels below use the mounted spelling.

| Turret | Weapon | Turret slot | Barrel slot | Muzzle slot |
| --- | --- | ---: | ---: | ---: |
| 01 | `MissleRackFrontLeft` | 13 | 21 | 104 |
| 02 | `MissleRackBackLeft` | 12 | 20 | 94 |
| 03 | `MissleRackBackRight` | 17 | 22 | 111 |
| 04 | `MissleRackFrontRight` | 18 | 23 | 112 |

Run the zero control, then 01, 02, 03, 04. At 8 bind one
`CreateSlider(owner,barrel,0,0,0,-1,true)` per barrel in table order
with precedence 1. Use the [T06 barrel names](../T06/model-queries.tsv).
After samples at 24, 40 and 56 call `SetGoal(0,0,d)` on each slider.
Set d to +1, -1 and 0 world units on the selected barrel only.
All others stay at zero. Keep the sliders alive. Never move a muzzle
directly. Sample the body, each turret, barrel and muzzle, then plasma
tips 91 and 119. For present names compare `GetPositionXYZ(name)` to
`GetPosition(index)` and record `GetBoneDirection(name)` as world XYZ.
On sim-33 sample the old slots by index and require no new name.

Predict the change on the next sample at 25, 41 and 57. Check every
intermediate tick against the zero control at that tick. Require equal
body poses, turret poses, directions, unselected branches and plasma
tips. For each sim-34 barrel position B and forward direction D predict
the marker component by component as
`f(B + f(D * f(18.360000610351562 * f(0.05))))`, where f rounds to
nearest binary32, ties to even. Use [T82's frame arithmetic](../T82/frame.mjs)
and [T95's per-link additions](../T95/findings.md). Require the selected
barrel to advance one world unit along D, retreat to one unit behind
baseline, then return. Only its marker may follow. A common body
displacement or inactive slider cannot distinguish a swapped parent.

After sampling at 16, 32, 48 and 64 call
`weapon:PlayFxMuzzleSequence(muzzle)` once per row in table order.
Protect each induced call with `pcall` and record its status. Require
the exact parent error or candidate success. Check both attached
emitters per candidate call against the live flash list. This is an
induced effect. It earns no target, firing or damage credit.

On each untouched motion recording run the sampled ordinary reader at
focus 0 with client data retained. Repeat at that focus
with `--keep-client-data --view-bench FILE --view-poses --view-effects --effect-dump PREFIX`.
Use serial views without packet capture or effect counters. Keep the
lockstep and client CSV files and join report. Match the lockstep
creates by actor, bone, blueprint, creation order and multiplicity.
Predict no such parent creates and 32 on sim-34 per run. Require
unique effect IDs, successful creation and positive ticks. Compare
each first position to the same template, bone and creation beat in
the zero control. This removes fixed emitter offsets. Require the
selected branch's displacement to equal its marker displacement
within 0.01 per axis, the limit for two positions printed to
hundredths. Require identical printed positions elsewhere and after
return. Check the client separately by effect ID. Keep particle counts
separate from positions. Unstable displacement or an ambiguous join
leaves placement open. The dump records one position per effect.
Continuous following requires successive positions on the same live
effect ID across a slider change.

## Separate combat from induced calls

For each row run hold then automatic fire through beat 220. Spawn
the shooter first and the target on army 2. At 8 set only the
automatic shooter's fire state to `'2'`. Then for air targets in
both arms call `IssueMove({target},{104,GetSurfaceHeight(104,z),z})`
with the starting Z. Leave the other actors alone. Never set a target, force
a shot, create a projectile, apply damage or invoke an effect in
these cases.

| Shooter | Target and starting XYZ | Weapon labels |
| --- | --- | --- |
| URA0104 | UEA0107 Air (120,24,94) | `AAAutocannon` |
| URA0104 | UEL0202 Land (120,16,92) | `EMPCannon` |
| URS0201 | UEL0202 Land (128,16,140) | `ParticleGun` |
| URS0201 | UEA0107 Air (120,20,182) | `AAGun` |
| XEA0306 | UEA0107 Air (120,24,104) | All four missile racks |
| XEA0306 | UEL0202 Land (120,16,94) | `PlasmaLeft`, `PlasmaRight` |

Sample each listed weapon's `GetCurrentTarget()` and
`GetAimManipulator():GetHeadingPitch()` in radians. Record body pose,
turret and barrel directions, known muzzle points, health and layers.
Record `AddOnDamagedCallback(fn,-1,-1)` with both entity IDs. Require
the intended target, an aim change relative to the body, a native
projectile request and a distinct projectile birth and update. Check
[family-1 entries](../T24/attack/findings.md) against hold. Exclude
shared births and shots first seen after death from damage attribution.
Check shooter-attributed health loss independently. Never assign shared
damage to one rack. Preserve later muzzle requests, errors and missing
shots. Expect no shooter fire or damage in hold.

For a separate death trial use URA0104 as the held victim and two
UEB2304 on army 2 at (104,16,104) and (120,16,104). Set both guns
to `'2'` at 8, then call `IssueMove({victim},{144,16,80})`. Run seeds 9821,
9822, 9823 and 9824 in order through beat 220. Record actual hits,
death and the exact light selector, if observed. The mounted death
routine chooses among nine entries. The requested right leg is entry
8. Never change the draw, search for a favorable seed or count a
numeric 26 as the string.

Finally, in separate cap-32 cases at 8 call the URS0201 `ParticleGun`
and `AAGun` muzzle sequences on their T100 rack entries. For URA0104
call `CreateDefaultHitExplosionAtBone(owner,owner.AirDestructionEffectBones[8],0.5)`
from `/lua/defaultexplosions.lua`. Use one fresh owner per case and
the same protected-call checks. These controls isolate the caller.

## Evidence and decision

Use a sampled server, then clean ordinary playback, sampled ordinary
playback and sampled selector observer at focus -1. In clean mode
omit only observation callbacks and queries. Keep every action, wait
and protected call. Use [T98's paired checks](../T98/METHOD.md#admission-and-publication)
with this case's cap and registry. Compare all live states, checks
every 50 beats from zero, actual reports and advances through EOF.
Compare [shared reader tails](../T91/boundary.md) separately. Require
identical sampled events, clean action projection, controls, ordered
registrations, reads where traced, warnings and exit within each
comparable pair. Compare both editions over the live interval. Predict
identical cargo and hold histories. Keep combat differences after a
failed parent call. Apply [T90's startup exception](../T90/clock/DESIGN.md#fault-classification)
only with its matched control. Compare focused output only with
same-focus controls. Preserve every failed attempt.

Use `SCFA_QUERY_TSV` only on the observer. Apply [T100's exact keys](../T100/requests.tsv) to every occurrence.
Require the active level-zero model and unique actor, argument 2,
rule `extended`, string and correct API. Distinguish parent errors,
sim-34 hits at T104 slots, ordinary misses and new consumers. A
selector trace on playback proves a playback call. Record successful
live calls only with direct writer evidence. Never infer call time
from ordinal or infer a hit from silence.

Check the interfaces in the [pinned engine](../../../GOAL.md) under
`src/moho` using `EntityLuaFunctions.cpp`, `UnitLuaFunctions.cpp`,
`UnitLuaGetters.cpp`, `UnitWeapon.cpp`, `CAimManipulator.cpp`,
`CCommandLuaFunctionRegistrations.cpp`, `CUnitLoadUnits.cpp`,
`CAiTransportImpl.cpp`, `CSlideManipulator.cpp` and `CEfxEmitter.cpp`. Use
`docs/SWITCHES.md` and `src/headless/ReplayEffectDump.cpp` for dump
limits. Check the [pinned packages](../../runtime-inputs.tsv) in place.
`units.nx2` supplies the three unit definitions and scripts.
`lua.nx2` supplies `sim/Unit.lua`, `sim/weapon.lua`,
`sim/weapons/DefaultProjectileWeapon.lua`, `sim/weapons/uef/TSAMLauncher.lua`,
`EffectTemplates.lua` and `defaultexplosions.lua` under `lua/`.
Publish only screened facts. No original game files are needed.

Independently recount the raw rows. Reject a swapped parent at equal
rest, a changed hook, a one-tick delay, a missing sibling, a lost
emitter, a replay-only call labeled live or an induced shot labeled
automatic. Record first differences and unmatched tails per stream.
Stop attribution on changed inputs or observer effects. For changed
histories use [T101's reverse controls](../T101/method.md). Score
each obligation under the [FAF 3840 decision rule](../../../FAF3840.md#decision-rule).
Missing evidence stays inconclusive. Never fill a missing case with
a different seed, an old recording or a new provider input.
