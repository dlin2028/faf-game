# T96. Does a moving frame carry its rounding into play?

Freeze this protocol before implementation or native observation. Use the
FAF 3840 sim-32 kit and scfa-re 3478e1617c8d20e97d5ec1789c58b70ebf759406.
All inputs are original synthetic choices or the project's independent
recipes. This is a capped local diagnostic. It gives no evidence of
service admission, peer compatibility or a correction to the provider.

## Question

T95 supports binary32 additions at individual links on its static
owner. T90 supports additive relative keys on a direct slider. Its
changing tap could leave all recorded state and view rows unchanged.
Neither result establishes what an independent entity inherits from
a moving multi-link frame. Test a new owner and cargo. Keep the entire
script fixed. Change only one X component in the last key of one track.
The cheapest falsifier is a single baseline recording and its playback.
They test the predicted moving fork, follow latency and release first.

## Reconstruct the inputs

Use the T90/clock DESIGN.md and BASE.md clock U recipe. Keep the four
independent field files except the script, the match, mount order, seed,
players and engine settings. Replace both unit registrations, both mesh
registrations, both models and the clip. Remove the old unit paths.
The 13 inputs and one private receipt must be the only files. Use the
public T90 generator, T95 inventory checks, T82 frame calculation and
spec/forms/reproduction/reproduce.mjs. No original content is an input.

Use T90's stationary scale-one unit template and its mesh registration.
Replace zbv9002 with zkt9601 and both human labels with "Transfer cradle".
Replace zbv9000 with zkt9602 and both labels with "Transfer parcel".
Preserve every other field. Use MODL v5 at scale (1,1,1), detail zero.
All shapes are untapered blocks on slot 0 without cut or shift. Use
side and cap material 0. For the owner use two (.125,.5,.5) blocks
centered at (X,.25,0), X = -.1875 then .1875. Use one (.5,.5,.25)
block centered at (0,.25,0) for the parcel. The parcel has root alone.

Let u = 2^-17 and e = 3u/8. Units are world units. The owner origin is
(104,16,80). Use WXYZ I = (1,0,0,0) and Y = (0,0,1,0), a half-turn
about Y. Every model-space rest position and local translation below
has Y coordinate zero. The yoke adds (2,0,-4). Every other local
translation is along X. Use inverse pitch 0 for rest I and the full
quaternion inverse for rest Y. Both terminal inverse records must
match byte for byte. Verify these local and cumulative rest values
exactly in model space before running.

| Slot | Name | Parent | Local X | Local rotation | Rest X | Rest Z | Rest rotation |
| ---: | --- | ---: | ---: | --- | ---: | ---: | --- |
| 0 | root | -1 | 0 | I | 0 | 0 | I |
| 1 | yoke | 0 | 2 | Y | 2 | -4 | Y |
| 2 | rail | 1 | 3 | I | -1 | -4 | Y |
| 3 | arm | 2 | 1+e | I | -2-e | -4 | Y |
| 4 | tip | 3 | 2+e | I | -4-2e | -4 | Y |
| 5 | dock | 4 | 1+e | Y | -5-3e | -4 | I |
| 6 | plain | 2 | 4+3e | Y | -5-3e | -4 | I |
| 7 | spur | 1 | 3 | I | -1 | -4 | Y |

Write /units/zkt9601/transfer.sca as ANIM v5, duration one second,
two frames. Tracks in order are rail and spur. All keys have I and
zero Y and Z. Both start at X = 3. Run the arms in table order,
one fresh directory and process pair per arm. Always compare to base.
The arm name belongs in the receipt only. No script branch reads it.

| Arm | Rail end | Spur end | Intervention |
| --- | ---: | ---: | --- |
| base | 7 | 7 | Matched moving tracks |
| spare | 7 | 11 | Same extra motion on an unconsumed sibling |
| load | 11 | 7 | Extra motion on the ancestor of the attached cargo |
| fine | 7+u | 7 | Held numerical transfer with midpoint tie |

Leave fine unmeasured until all three preceding arms qualify.

## Sample schedule

Use T90's clock U from the same kit. Require its separate pulse and wait
checks for each process role. Initialize armies on population. Fork one
task at OnStart. WaitTicks(5) resumes at 5. Record begin, precision,
requested and actual births. Create the owner, then the parcel at
(120,16,80), army 1, Land, explicit XYZW identity. Require each live
unit, scale 1, distinct stable IDs and every declared name at its exact
slot. WaitTicks(4) resumes at 8. Record the rest owner, every point
in slot order by both GetPositionXYZ(name) and GetPosition(index),
and the parcel with its own origin and parent. The parcel must report
itself before attachment.

At 8 attach parcel bone 0 to the owner's dock with AttachBoneTo.
CreateSlider on rail with goal (2,0,0), speed -1, false, precedence 1.
Use CreateAnimator(owner,false), precedence 2, play the clip once
without looping at rate 5. Keep relative mode. Record armed. Fork one
WaitFor task and require one wake at 10, anywhere within that tick.
At each successive WaitTicks(1) from 9 through 15 log time, fraction,
duration, owner, all points, parcel and parent in that order. Time
and fraction are .5 at 9 then 1. Duration is always 1. After the
readings at 12 detach the parcel with DetachFrom(true). Require true.
After the readings at 13 mask rail alone with
SetBoneEnabled('rail',false,true). End after the last parcel at 15.
Separating release and mask by one update avoids the T90 coincidence.

## Frozen binary32 predictions

Apply T82 controls and world to the decoded chain at scale 1. Replace
the local rail and spur X before composition with T90's relative rule
current + (key - rest). Current is 3+2 on rail and 3 on spur. Ignore
the key on rail only after masking. Compose in binary32 at every step.
The yoke reverses X before the world addition. Both terminal half-turns
restore an identity orientation up to sign. All samples have Y = 16.
Root and owner stay at the origin. Every other point has Z = 76.
Yoke X stays at 106. Use the following exact world X values.

| Arm | Rail at 9 | Rail at 10 through 13 | Spur at 9 | Spur at 10 through 15 | Cargo at 9 | Cargo at 10 through 15 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| base | 99 | 97 | 101 | 99 | 95 | 93 |
| spare | 99 | 97 | 99 | 95 | 95 | 93 |
| load | 97 | 93 | 101 | 99 | 93 | 89 |
| fine | 99 | 97-u | 101 | 99 | 95 | 93-u |

At 8 both rail and spur have X = 103. At 14 and 15 rail has X = 101
in every arm. For every sample with rail X = R, arm X = R-1,
tip X = R-3, dock X = R-4 and plain X = R-4-u. Each separate
subtraction loses 3/8 of one destination step. The single translation
loses 9/8 and rounds to one step. In fine the extra half-step at 9
rounds to the even integer. The full step appears at 10. From 9 the
parcel origin has Z = 76. Parent is the owner through 12 and self
from 13. It follows dock on the same sampled tick through 12. It
keeps the last attached position after release even when dock moves.

A collapsed rest transform predicts dock at plain. A world-space
positive slide would reverse the sign of its contribution. Overwrite
would put base rail at 101 then 99. Ignoring the clip would give 101
throughout. A delayed consumer can show the previous dock position,
including X = 95 at 10 on base. A continuing link after release would
move the cargo to 97 by 15. Each rejects the affected rule. Preserve
the first differing sample without shifting the observation window.

Use D3V1 pipe-separated rows with tick from GetGameTick, event and
event fields. Require 98 rows, exact order except wake, and no mixed
revision. Log IDs as decimal strings. Read orientation XYZW and print
WXYZ. Accept either sign of identity on the owner and at births.
Print all numeric components with %.9g. Require canonical nine-digit
rendering and binary32 equality, allowing either sign of zero. Use
93, 93-u, 93-2u, 99, 99-u as an adjacent-step precision sentinel.
Any precision loss, false selector, alias, missing, extra, malformed,
misordered or late observation invalidates the comparison.

Use these event fields after the tag, tick and event name.

| Event | Fields in order |
| --- | --- |
| begin, end | 1 |
| precision | Five sentinel numbers |
| spawn | Unit ID, requested XYZ, WXYZ |
| born, owner | Unit ID, entity ID, scale, XYZ, WXYZ |
| point | Slot, name, named XYZ, indexed XYZ |
| cargo | Entity ID, parent label self or owner, XYZ |
| armed | Slide 2, slider precedence 1, animator precedence 2, rate 5 |
| wake | No fields |
| clock | Time, fraction, duration |
| release | true |
| mask | rail |

## Independent publication test and stop rule

Use the T90 private isolated server at speed 10 through beat 32 and
its untouched replay at focus -1. Capture the first army's view packets
and ordered entries on playback. For each arm require role agreement
on all tagged events, the 33 live states at beats 0 through 32 and
the scheduled check at 0. Verify recording identity, stored report,
reads, registration, pinned kit and tools, mount order, focus,
termination and all warnings independently. Use only T90's exact
qualified pre-begin exception with the matched unrelated same-kit
same-role control. Retain the initial rejection. Keep later rows
separate. A check at 0 cannot see a tick 9 motion.

Compare each later arm to base with stable entity IDs. Require equal
checks and identical ordered entry keys throughout. In spare require
identical states, views and entries on all live beats despite the
measured spur change. In load predict the first changed state, packet
and entry at the moving sample's beat 9 or the immediately preceding
publication boundary 8. Record each lane separately. First changed
entries must be parcel updates identified by its actual decimal ID
converted to eight lower-case hexadecimal digits. Classify all later
differences separately. Do not infer an ID from its prefix. Freeze
these three observed first beats before fine. In fine each lane must
first differ exactly one beat later than in load, again on the parcel
for the entry lane. A null result in fine after a positive load tests
whether an observable single step is lost before publication. It
cannot identify quantization or a particular internal contributor.

Stop progression on the first failed admission, contradictory sample,
unexplained diagnostic, role mismatch, failed control or contrary
publication prediction. Preserve the full logs and first discrepancy
for each lane. A setup failure leaves the physical rule untested.
A publication failure does not erase a qualified local point reading.
No fitting, retiming, input substitution or tolerance changes.
Independently falsify later by switching only the consumer to plain
on a fresh actor. Predict an extra negative step on attached X and
its persistence after release while all owner points stay fixed.
Do not apply any result to original units or untested gameplay.
