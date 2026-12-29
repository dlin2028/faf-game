# Boarding, building and sinking engineers

For FAF 3840 keep the existing carrier sockets, movement, aiming
controller, economy and effect code. Resolve the active detail-zero
rider or builder by model path. Apply the measured
[controls](../v2/engineers.tsv) with the same word ordering and scale
as [aircraft water impacts](2026-12-28-aircraft-impacts.md).
Each row supplies one local translation in model units, the expected
binary32 product in simulation units and signed WXYZ. Preserve small
terms and signed zeros. Compose each child under its listed parent,
including when the root translation is zero. Recompute inverse binds.
Keep the independent shape and all unlisted local transforms.

## Transport

On XSL0105 use 0 → 3, on URL0105 use 0 → 4 and on UAL0105 use
0 → 6 for `AttachPoint`. A socket is a child of the body root,
separate from the build arm. Match the carrier and rider frames,
allow the runtime to change parent and use its normal updates of
the passenger and any radar contact. The first script read with a
new parent can still show the previous body. Check that transition
and the next published state separately. Preserve UEL0105 with its
already matching seat. The 28 measured wheel samples for URL0105
leave 0, 3 and 4 constant. The 51 opening samples for UAL0105
leave 0 constant and do not address 6. Bind slot 0 by name in
the existing UAL0105 opening action at every frame, duration
1.6666666269302368 seconds. Retain independent moving parts.
Use relative mode and precedence 1, even at time zero with no
advance. Copy the *measured local control* for the static sample
at all phases. The correction is computed by the reader. For
the measured quaternion, conjugate times sample gives WXYZ
3f7ffffe 00000000 00000000 00000000. The active local W and X
become 3f7ffffd and 33b504f2. Do not bake this second product
into the model. [T250](../reference/fixtures/T250/method.md)
distinguishes this from binding the seat alone on two recordings.

## Work

For XSL0105 map heading to 1 under 0, pitch to 2 under 1 and
the construction muzzle to 4 under 2. Use the runtime's existing
priority 5 controller and local axes. No other action contributes
at the observed turn. On A29 the engineer starts turning on the
poll after script tick 2614. Heading changes in steps of binary32
−0.6283185482025146 radians until the target is reached. At 2619
heading is −2.7553415298461914 and pitch is −0.16524183750152588.
Do not advance the work by a beat when the arm is still turning.
For URL0105 both axes reference 3 below 0. Leave the other
builder designs unchanged pending their own timing evidence.

## Water

A dead hover engineer can still receive a numeric water-effect
read. On UAL0105 include 8 below 0. Neither slot depends on an
opening panel. The measured sample in A08 is at script tick 4001.
The body is at Y 18 and the surface at 17.5. Selection 8 gives
Y 17.354131698608398 and enables the lifetime draw in [50,200].
The sim-85 value 18.322757720947266 suppresses it. Preserve the
ordinary branch and all draws, including when the slot is dry.

## Checks

Reject duplicate, out-of-range or unconnected controls, inconsistent
scale, name conflicts or a changed hierarchy outside the measured
path. Compare the independent writers. [T249](../reference/fixtures/T249/method.md)
checks the arm through the full turn and the water read. Verify
the unchanged streams of [T246](../reference/fixtures/T246/method.md)
including A02 3694, A03 4580, A05 3502, A08 4002 and A29 2618.
Record the next failures. Retain earlier editions and repeat
ordinary AI, combat, transport, T03, T07 and T114 checks.
