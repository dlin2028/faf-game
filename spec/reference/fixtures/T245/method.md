# T245 · Artillery readiness

Follow the [T237 procedure](../T237/method.md) with seed
9821 through beat 320. At script tick 5 place URL0401
at (42,16,44) facing +Z, an opposing UEB1301 at
(212,16,82) and a friendly UEL0105 at (200,16,82).
Wait three ticks and order an ordinary attack.

Measure the [opening clock](animation-timing.tsv) and
[transition](transition.tsv) for slots 28 and 8 at every
poll from 10 through 100. At 9 the enable flag has already
cleared but the earlier aim correction is still visible.
An advance at rate 2.5 adds 0.25 seconds per tick and
clamps at 76. Apply aim again from 77. Keep the separate
[readiness observations](gate.tsv) for all twenty launches.
At 87 the indicated angle is 65.56768798828125 degrees
and rest reads 34.99994659423828 degrees. The difference
drives the controller at 8. It finishes at 98. Request
and creation coincide for all but the first projectile.

Check [admission](admissions.tsv) and [file reads](access.tsv).
Use the [firing rules](../../../changes/2026-12-28-defenses-and-artillery.md)
and [controllers](controllers.tsv) for the [launches](launch.tsv).
T237 defines clock, axis and binary32 conventions. Compare
measured XYZ and signed forward separately from predicted
muzzle WXYZ. Sim-84 differs on 312 states and 5 scheduled checks.
