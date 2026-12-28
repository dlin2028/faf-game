# Mobile firing controls

Extend the [V2 action contract](../v2/README.md) using the same
parent-local representation as the [four moving attachments](2026-12-28-moving-attachments.md).
Use a measured contribution for every bound joint on the weapon path.
Match signed rest frames and use the measured sample even when
all its components are fixed. Keep an absent contribution unbound.
Preserve the independent legs, unrelated motion, model bytes and
clock. Append a missing active control by exact selector after the
existing bindings, in parent-first order. Keep each branch once.
Reject a shared slot if its timing, bind or contributions disagree.

## Light infantry

On the combined vehicle trial, the next unequal shots in T07
and T03 were URL0106 MainGun CDFLaserLight01 bursts at beats
1,958 and 2,499. The first 18 observed launches traced directly
to this type. Restore the full moving path 0, 3, 6, 9 at scale
.015 over 31 frames and three seconds. The endpoints agree.
Keep AttachPoint absent as in the T16 passenger lookup.

UEL0106 fired a separate TDFMachineGun01 at 1,994 on T07.
Use 0, 1, 5, 9 to drive the right muzzle at 17 and 0, 1, 6, 10
for the left at 18. Both exits inherit. Keep the passenger socket
at 13. Use 66 samples over 65/30 seconds at .0625 scale.

Run both approaches with each change separately, then both.
Check existing combat recordings, stable joins and named selectors.
Compare full native states, checks, order, time bounds and results.
Do not attribute an earlier match to a later change.

UEL0106 alternates right then left. Seven T07 shots begin at
script tick 1,994. During tracking suppress the torso subtree
but continue to play the root. A target change reaches that mask
at the following sample. The held step at 2,003 applies stored
heading then pitch, between steep-arm tracking steps that apply
negative pitch then heading. These effects belong to the live
controllers. Do not bake aim, masks or elapsed times into the walk.

## Other light weapons

| Unit | Route | Firing rule |
| --- | --- | --- |
| UAL0106 | 0 → 2 | Three launches from 2 on each event |
| URL0107 | 0 → 5 → 10 → 12 and 13 | Aim through 12, then alternate exits 12 and 13 |
| XSL0101 | 0 → 1 → 4 → 8 | Hold 0 at rest with a binding |

URL0107 uses the muzzle direction. Preserve the small constant
root translation and unequal endpoints on 5, 10, 12 and 13.
The other two prefer the firing solution when available. Do
not add a walk mask. Check all three in their moving attacks.

## Commander primary weapons

| Unit | Path | Yaw and pitch | Inherited slots |
| --- | --- | --- | --- |
| UAL0001 | 0 → 1 → 6 → 11 → 15 → 17 → 23 | 1 and 15 | 17, 23 |
| UEL0001 | 0 → 1 → 6 → 11 → 16 → 26 | 1 and 16 | None |
| URL0001 | 0 → 2 → 10 → 15 → 22 | 2 and 15 | None |
| XSL0001 | 0 → 1 → 3 → 8 → 12 → 21 | 3 and 12 | None |
| UAL0301 | 0 → 3 → 7 → 12 → 14 → 19 | 3 and 14 | 19 |
| UEL0301 | 0 → 3 → 6 → 13 → 15 → 17 → 24 | 3 and 15 | 24 |
| URL0301 | 0 → 3 → 11 → 17 → 25 → 27 → 29 → 41 | 3 and 29 | None |
| XSL0301 | 0 → 1 → 2 → 6 → 14 | 2 and 6 | None |

Use the last slot for the muzzle. Reuse the measured parent
path through 2 on URL0001 and 3 on UEL0301. Keep the beam and
pod paths intact. Keep the fixed rotation correction on URL0001
slot 10. Preserve the pitch-to-rack separation on UEL0301. Both
Seraphim roots have a held contribution. Preserve unequal ends
on all moving controls of UAL0301, URL0301 and XSL0301. Do not
force a seam on the other paths.

Apply the existing V2 interpolation and relative playback before
native aim. The eight primary weapons use the firing solution for
direction and have no walk exclusion. Preserve the engine's charge,
aim and recoil. Test the approach even when the shot occurs after
stopping. Aim can retain state from movement.

## Records and checks

The 28 December 2026 review used the pinned FAF 3840 providers
and the [V2 action schema](../v2/README.md). Use the JSON named
for each unit under [actions](../v2/actions). UEL0106-right carries
the shared body through slot 1 for UEL0106-left. URL0107-12 carries
the parent path through 10 for URL0107-13. The two `-gun` files
continue the original V2 branches. File names use lowercase.

The [T03](../reference/fixtures/T03/pins.tsv) and
[T07](../reference/fixtures/T07/pins.tsv) comparisons isolate each
short burst. At their first unequal shots the URL0106 clocks were
1.3026330471038818 and 2.6027417182922363 seconds respectively
at rate 10. The UEL0106 shot used 1.4437904357910156 seconds at
rate 5. Across the two providers all 2,280 sampled world positions
and signed forward directions agree with prediction using each
provider's controls. Forward does not determine roll or quaternion
sign. In the next T07 window both the overcharge at 2,683 and
ordinary shot at 2,690 use UEL0001 exit 26. The measured chain
reproduces world positions and directions at all six slots.

For the other three light weapons, both observers agree on the
type and timing of 152 launches, including 14 in motion. The
commander observers agree on 89 launches after stopping. Both
surveys confirmed the model and action reads. The timing surveys
alone do not measure live orientations. Compare all signed control
components before evaluating the ordinary combat recordings.
