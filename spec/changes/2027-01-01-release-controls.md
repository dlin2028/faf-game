# T692 · UAL0301 construction and landing inputs

At release on the [T691 route](2027-01-01-release-construction.md)
the ordinary sim-130 order and progress agree. The measured source
positions do not. In the early probe one attached emitter and three
beams use Arm_Right_Build at script tick 256, still folded. In the
late probe they use it at 268, with the release at its endpoint.
Two more emitter calls in each probe read Leg_Left_B03 and
Leg_Right_B03 at tick 257 before the switch to release.

Use the screened simulation measurements only. Preserve the existing
independent model, numeric slots, rest pose, visual design and every
unrelated track. Read the generated binding at each numeric slot,
including the private intermediate names. For groups 83 (fold) and
84 (release) append in slot order 6, 11 and 13, retaining the
0 → 3 → 6 → 11 → 13 → 18 chain. In a second intervention also
replace the existing tracks for slots 1, 2, 4, 5, 9 and 10 on 83
at their current indices. Do not assume an effect request on 84
from the observation on 83.

Check every parent, current key digest and timebase. Apply local
XYZ and WXYZ binary32 values directly, repeating a single component
through all frames. Preserve signed zero, 81 or 17 frames, respective
duration bits 402aaaab or 3f088889 and unit scale 3e051eb8.
Reject a missing parent, duplicate target, unexpected existing arm
channel, unequal component length or digest. Pack via the project's
independent writer and verify by decoding.

Compare both interventions on the same four native recordings.
Separate direct emitter and beam request coordinates from construction
timing, arm heading and pitch, clock and path samples. The first
intervention should retain any independent discrepancy at the legs.
Require actual recovery at the measured consumer before admission.
A discrepancy confined to animation or aim readings does not establish
a changed live state. Preserve earlier editions and test all prior
behavior after installation.
