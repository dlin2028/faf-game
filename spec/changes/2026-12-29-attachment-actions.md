# Active contacts and passenger pose

Apply [V2.2](../v2/attachments/README.md) starting at sim-87.
Preserve the [sim-86](../reproduction/sim-86.md) recipe, earlier
packages, original match inputs and engine. Use only the signed
gameplay controls. Keep independent geometry, unrelated joint
names and movement. Never correct a result at a particular beat.

## Motion inputs

Read local XYZ and WXYZ in slot order at the model's scale.
Preserve signed binary32 values for rest and samples, including
zero. Keep the parent index and recalculate composed bind and
inverse bind data. Use the caller's exact selector when specified.
An unnamed slot keeps its independent name for animation binding.
Reject unknown or repeated slots, invalid parent order, name
conflicts and inconsistent bindings. Never substitute a body
origin for a failed socket request.

For each relative channel use the [action timing and word order](../v2/attachments/README.md#t254--dynamic-use).
A single component value repeats through the action. In a sequence
a suffix `*N` repeats that word N times. Expand to precisely the
declared frame count and require the channel digest. The key times
are equally spaced from zero through duration inclusive.
Let the runtime clamp, wrap and blend. Apply the relative transform
at model scale before accumulating the owner and chain. Unbound
slots pass through. A held controller still contributes. Refuse
a nonfinite component, missing curve, incorrect duration, mixed
case change, duplicate track or a changed parent path. Keep the
ordinary independent and production writers separate.

## Target choice · T251

Use [registered order](../reference/fixtures/T251/targets.tsv).
Add the UAL0001 walk tracks 2, 3, 4 and 5 and XSL0001 tracks 2,
4 and 7 to the existing target routes. Reuse their shared weapon
ancestors, checking for duplicate keys. XSL0001 lacks Head.
The UAL0001 walk has 29 samples. XSL0001 has 57.

In A22 at script tick 2519 XSL0101 launches at UAL0001 Head
through 0 → 1 → 4. Its walk clock is 0.03236103057861328
seconds at rate 2.5. Use the active pose. The [selected target](../reference/fixtures/T251/A22-2519T-birth.tsv)
is (343.2613525390625, 30.440279006958008, 142.71965026855469).
The sim-86 coordinates were (343.2554931640625, 30.438236236572266,
142.72059631347656). A change only to this head must restore
the projectile rotation and first integration at the same muzzle
position. Check the simultaneous shot separately, then A17 and A26.

## Water and docking · T254 to T257

Use every numeric water control of URL0105. Link 8 below 1
and 9 below 2, retaining ten slots. Emit the full 28 signed
samples of AWheels, including the constant root, arm and socket.
A02 reads the [held root](../reference/fixtures/T254/water-stage.tsv)
when attaching to a sinking actor. Its first mismatching state
on sim-86 is 4738. At equality with the water surface the
lifetime branch is enabled.

For UEL0105 keep thirteen slots. Link 5 below 4, 10 below 1,
11 below 2 and 12 below 5. Both actions bind 0, 1, 2, 3, 4, 5,
10, 11 and 12 over 51 samples. [A05](../reference/fixtures/T254/boarding-stage.tsv)
reads water priority 0 at frame 50, then opening priority 1 at
frame zero. The carrier UEA0107 uses seat 19. The passenger
uses 6 directly below 0, unbound in both actions. In [A08](../reference/fixtures/T255/A08-4753W-controls.tsv)
the same socket is a shot target at 4753. The water clock is
1.2666665315628052 seconds with rate −1. Snap phase
37.999996185302734 to frame 38. Opening stays at zero.

For the first UAA0107 seat retain the passenger path from 0
to 5 on UAL0201 and 0 to 3 on UAL0101. Use [T256](../reference/fixtures/T256/A52-3466-controls.tsv)
in A01 at 4794 and A52 at 3466 and [T257](../reference/fixtures/T257/A01-5007-controls.tsv)
in A01 at 5007. Neither uses a passenger animation at attachment.
The parent changes on the last lift pose. Check the nine lift
and nine follow samples independently. Preserve native quaternion
hemisphere selection and use the current seat. A script read
can lead the published pose by one tick.

## Destruction · T258 and T259

In A02 at 6131 XSA0107 selects Exhaust, 0 → 1 → 15.
Keep all existing seats 2 through 14. The [measured height](../reference/fixtures/T258/sink-waterline.tsv)
is 22.701326370239258 against a surface of 22.5. Linking 15 to 0
produces 22.306013107299805, triggering an extra lifetime draw
of 115. Subsequent bombs show different horizontal velocities
even with identical launch positions and rotations.

Use the [two further water reads](../reference/fixtures/T259/waterline.tsv).
In A01 URS0203 slot 3 below 0 is at 17.499977111816406 against
17.5 at 6186. This enables a lifetime draw of 140. Leave the
existing carrier attachment intact. In A05 the active URS0103
sinking root controls Back_Wake at 11. Use the three loaded
sink actions with 1001, 892 and 892 samples. Bind only root 0.
All 16 slots are selectable. At clock 1.9648884534835815
the first action puts 11 at 17.77977180480957 on tick 7316.
The previous candidate produced 17.482704162597656 and an extra
draw of 175. Restore the inputs without altering random draws.

## Folding · T259

DEL0204 uses the retained model. Supply the observed missing
AFold1 with 79 frames and duration bits 40266666. Its root name
is DEL0204. Slot 1 is Body. Include 0, 1, 2, 3, 4, 6 and 7 and
leave muzzle ends 5 and 8 and socket 19 unbound. The rider
path is 0 → 19, the UEA0107 seat is 0 → 1 → 23. The fold
clock was unavailable. The contributing root is constant with
W 3f7fffff and rest W 3f800000. Observe the [nine following poses](../reference/fixtures/T259/A08-10098-follow.tsv)
after the parent change at 10098. Keep unverified leg motion
outside the measured rules.

## Verification

Use the [current-reader method](../reference/fixtures/T246/method.md)
with matching seeds, recording and field IDs, no observers or
prefix cuts, separate result beats and explicit end status. The
numbered diagnostic cases describe successive first differences
after earlier corrections. Require the named events to align.
Repeat ordinary T114, T04, T03, T07, aim, combat and transport.
Report any earlier mismatches and losses. Do not credit a read,
an extrapolated quaternion or an exhausted input as a game end.
