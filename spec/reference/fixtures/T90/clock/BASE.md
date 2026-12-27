# D2 synthetic binding experiment, revision 1

Frozen before implementation and before any native run. This is a local
diagnostic for T90 at scfa-re 3478e1617c8d20e97d5ec1789c58b70ebf759406,
FAF 3840 and sim-32. It establishes no original actor, replay, service or
standalone equivalence. Keep every attempted input and raw log private.

## Inputs

Use only project recipes from spec/reference/fixtures/T90, models.md,
model-queries.md, entities.md, scenario.md, the T06 and T21 scenarios, the
independent mesh and clip encoder, the flat Relay duel recipe, and the
ordinary local match writer. Preserve the nine package mounts and independent
content in their normal order. Append only this experiment's fresh mount at
the virtual root. Do not change the kit. Check all input identities, package
order, effective reads, profile isolation, tools and warnings separately.

Each attempt uses one copy of /maps/binding_lab.v0001/binding_lab_scenario.lua,
its companions, two new unit IDs zbv9002 and zbv9000, and one clip
/units/zbv9002/binding.sca. Use the same identity and bytes on the server
and reader within one attempt. Never combine mounts from different attempts.
Use 256 square cells, raw height 2048 at scale 1/128, dry, no props, Relay
duel starts and deposits. Use two easy AIs, factions 1 and 3, teams 2 and 3,
seed 9821, default settings, speed 10 and stop beat 32. No special hooks.

Each stationary unit has scale 1, explicit identity rotation, no weapons,
no movement, a two-cell square footprint, no collision shape and a rigid
half-unit cube on root. Children of root are tap, aux, cue in that order.
All local rotations are identity. Every translation is zero except tap X,
R = 2 for zbv9002 and 0 for zbv9000. Use MODL v5, one weighted root, four
total bones, and inverse rest records. The clip is ANIM v5, two frames,
duration 1 second, two tracks, identity rotations and zero translation
except for the X keys below. File length is 196 bytes.

| Variant | First track | X keys | Second track | Mask |
| --- | --- | --- | --- | --- |
| U | aux | 0,0 | cue 0,8 | none |
| H | tap | 0,0 | cue 0,8 | none |
| A | tap | 0,2 | cue 0,8 | none |
| M | tap | 0,2 | cue 0,8 | tap only |

U to H changes only clip bytes 32 through 34. H to A changes only byte 143.
M uses A's bytes and changes one mask setting in the scenario script.
Keep aux free of consumers. Never substitute a held clip in the provider.

## Schedule and predictions

OnPopulate initializes armies normally. OnStart forks one task. Wait five
ticks, spawn fresh units on army 1 at (64,16,Z) with explicit identity
quaternions, and wait three more ticks. Record actual creation tick and
setup tick T. Require their difference to be three. Require unchanged
owner origins, orientations and valid four-name skeletons. Record rest tap
and cue before any manipulator. A changed origin, spacing violation or
coincident owner site invalidates the attempt. Keep the cases 16 units
apart along Z. Use one new process per phase and variant.

Start each slider with CreateSlider(owner,'tap',S,0,0,-1,false).
Set precedence 1 except in the late case, where it is 3.
CreateAnimator(owner,false) has precedence 2. Play once, no loop, rate 5.
Enable overwrite only in designated cases. Mask with
SetBoneEnabled('tap',false,true) only for M or the attachment release.
Do not disable unit manipulators. Fork a separate WaitFor(anim) task at T.
Observe every successive tick with WaitTicks(1). Do not shift the sample
window after seeing a trace. Expect times and fractions 0.5 then 1,
duration 1, cue X offsets 4 then 8 and completion only on update two.
Record the actual wake tick independently. Expect T+2. If the scheduler
delays it, timing stays unqualified. Do not infer completion from cue.

These are exact world-unit X offsets from the owner at T+1 and T+2.
Y and Z must stay fixed. Stop on the first failed case. Preserve the
entire trace and earliest disagreement, including any earlier invalid row.

| Phase | Z | Mode | R | S | U | H | A | M |
| --- | ---: | --- | ---: | ---: | --- | --- | --- | --- |
| first | 32 | relative | 2 | 4 | 6,6 | 4,4 | 5,6 | 6,6 |
| controls | 32 | overwrite | 2 | 4 | 6,6 | 0,0 | 1,2 | 6,6 |
| controls | 48 | relative | 0 | 4 | 4,4 | 4,4 | 5,6 | 4,4 |
| controls | 64 | relative | 2 | 0 | 2,2 | 0,0 | 1,2 | 2,2 |
| controls | 80 | relative | 0 | 0 | 0,0 | 0,0 | 1,2 | 0,0 |
| controls | 96 | overwrite, late | 2 | 4 | 6,6 | 4,4 | 5,6 | 6,6 |
| controls | 112 | overwrite, disable on signal | 2 | 4 | 6,6 | 0,6 | 1,6 | 6,6 |
| attach | 32 | overwrite, H only | 2 | 4 | n/a | 0,0 | n/a | n/a |
| reserve | 32 | relative | 2 | -3 | -1,-1 | -3,-3 | -2,-1 | -1,-1 |

In the disable case use SetDisableOnSignal(true). Require cue to return
to zero on update two. Observe timing and positions through T+4 on all
cases. Repeat the second sample predictions at T+3 and T+4. The holdout
is the entire reserve phase. Keep it unmeasured until the first comparison
and controls have been reviewed with predictions unchanged.

## Rejection and independent tests

Run first U, H and A before M. H = U at 6 supports skipping identity.
H = 0 supports replacing the previous controller. H = 4 and A = 5 then 6
support relative composition. Only the first sample distinguishes A from U.
The neutral cases separate slider and rest effects. An overwrite order
reversal should recover the first row. Compare all variants, including
the moving cue. No prediction transfers to untested actors by association.

Run attach H separately. Spawn two extra zbv9000 units at (80,16,32)
and (96,16,32). At T before playback, attach each identity bone 0 to
the owner's tap using AttachBoneTo. Record both origins and GetParent
on every update. Require both parents to be the owner and both origins
to equal the owner by T+4. Preserve intermediate following latency.
At T+4 after the readings, call DetachFrom(true) on the second child,
require success and mask tap. Read again at T+5 and T+6. The tap must
return to offset 6, cue must remain at 8, and the child parents must be
the owner and the released child respectively. At T+6 require the first
child at (70,16,32) and the second at (64,16,32). Do not score intermediate
origins as settled. Record deviations on the actual update.

Any invalid selector, lost playback, callback fault, missing, duplicate
or mistimed observation, unexpected motion, extra file or changed input
precludes a positive observation. A rejected setup cannot answer a binding
question. Verify the expected files and raw tagged rows independently.
Preserve warnings and match evidence outside the mounted folder. Check
engine status, other warnings, provenance and effective reads independently
before interpreting any successful row check.
