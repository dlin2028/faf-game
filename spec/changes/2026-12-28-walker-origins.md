# Motion after weapon alignment

Start with [sim-47](../reproduction/sim-47.md). Test two
independent changes separately before combining them. Keep the
engine, initial placement, orders, clocks and earlier controls.

## Starting a fall

[T03](../reference/fixtures/T03/access.tsv) reads the second
death actions on UEL0106 and URL0106. [T07](../reference/fixtures/T07/access.tsv)
reads the first on both and the second on URL0106. Sim-47
reads these four actions in the two longer games as well.

Both units have a raised [root](../inventory/walking-weapons.json).
Their existing independent falls start at zero in model space.
Animation samples use absolute local coordinates. Starting at
zero lowers the whole body by .25732 or .28698 world units
before the fall. The URL0106 origin also moves back by .01778.
The discrepancy follows directly from comparing the first
authored pose with the linked root. This comparison cannot show
the effect of blending in the renderer.

Correct only `adeath01` and `adeath02` on those two units.
Keep the sim-47 slot, label, frame count, duration, direction
and fall distances. Take the root translation p and orientation
q from the [control frame](2026-12-28-walking-weapons.md#weapon-controls).
For each of the project's existing independent samples use
p plus the fall displacement in model axes and the product
q times the fall rotation in the [same WXYZ convention](2026-12-27-attachment-frames.md).
Use binary32 coordinates in the action file. The first stored
pose must equal the root. The ease curve, downward acceleration,
lateral displacement and mirrored turn must remain measurable
relative to that pose. Reject a different number of tracks, an
unexpected root or an action with an existing initial offset.
Do not introduce any new assets.

Test all samples from both independent encoders. Check that
no unrelated action or mesh changes. Test T03 and T07, including
their respective positive reads. If this change affects the
simulation, compare first divergence, scheduled checks, stream
lengths and outcomes before accepting it. Require no loss on
the eleven projectile and 23 earlier combat recordings.

## A moving paired gun

The [earlier test](2026-12-28-walking-weapons.md#motion-on-approach)
found a one-tick launch delay in `pairwalk`. A specification
reviewer checked the same URL0107 action and control chain,
using only full-cycle summaries. The local angles in degrees
have different means and midpoints of their extrema.

| Slot | Yaw, pitch, roll means | Yaw, pitch, roll half ranges |
| --- | --- | --- |
| 0 | 1.6393, .6525, .0915 | .1915, .9754, 1.2617 |
| 5 | .0179, −8.7910, −1.5869 | 5.4147, .3212, .2203 |

Local rotations at 10, 12 and 13 stay at identity and their
translation half ranges stay below .00000006 world units.
There is no extra moving support or firing mask to add. Use
one controlled test. Replace only the six centers in the
independent motion with the means above. Keep the displacements,
amplitudes, frequency, phase and leg bindings. Compare `pair` and
`pairwalk` with the same reference, retaining the original swing
if the change fails to improve the launch and state results.
Never tune a phase to a recorded shot or use original keyframes.

The centered swing did not improve the moving shot. The first
new projectile entry still appears at 62. The approach still has
160 differing states and three failed checks. The close control
remains exact. Keep the sim-47 swing.

The four falls alone kept all registry, state and scheduled check
streams byte-identical to sim-47 in the T03 and T07 trials.
This corrects the discontinuity in the authored data. No claim
of in-game visual or replay improvement follows from the fix.
