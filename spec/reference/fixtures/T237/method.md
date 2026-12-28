# T237 · Mobile artillery and tactical missiles

Use the [T113 field](../T113/inputs.tsv), case 40, seed 9821.
Use the same isolated writer, observer and ordered mounts as
[T232](../T232/method.md). Keep the two commanders on hold.
At script tick 5 place the shooter at (112,16,64), enemy
UEB1301 at (116,16,112), allied UEL0105 at (105,16,108) and
allied UEB1301 at (87,16,55). Wait three ticks, release the
shooter and attack the enemy structure. End at beat 270.

Use two independent recordings, two ordinary playbacks and
two observed playbacks. Check the [admission](admissions.tsv)
through the cap and the [resolved inputs](access.tsv)
before testing a candidate. All 5,334 registration rows,
live states, ordered view entries and checks must agree.
A reference researcher retains the recordings and raw data.
Only screened functional measurements enter this handoff.

The [launch table](launch.tsv) uses the script clock.
A poll precedes its tick's advance. Slots are zero-based.
The declaration uses one-based weapon, rack and muzzle order.
Hex components are binary32 words. Coordinates are world XYZ,
then WXYZ for a pose. The quaternion calculated for the muzzle
is a prediction. Signed forward and origin were measured
directly. Velocity at return and the next observation are
separate reads. See the [controller masks](controllers.tsv)
and [recoil by age](recoil.tsv).

For [each distinct observed action time](transition.tsv)
use the [action rules](../../../changes/2026-12-28-aircraft-and-artillery.md)
and [durations](animation-timing.tsv). Openers first
advance on tick 10. UEL0111 holds from 43 and UEL0304
from 29. Reload starts one tick after each XSL0111 launch,
clamps at age 24 and clears by age 59. The last stroke is
incomplete at the cap. No actor moved during the launches,
though body rotations changed.

Sim-83 first differs on both opening actions at beat 9.
The six recordings lose 1,148 states and 23 checks before
the correction.
