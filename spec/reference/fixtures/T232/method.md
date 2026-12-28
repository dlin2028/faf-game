# T232 · Direct missiles and aircraft guns

Use [Actor Lab case 40](../T113/inputs.tsv), seed 9821, focus
−1, view 0 through beat 110. Hold both commanders. After five
ticks create the shooter on Air and a hostile UEB1301 at
(112,16,92). Add a hostile aircraft and an allied UEL0105
at (104,16,91). Hold all four actors for three ticks. Release
the shooter, move the aircraft to X 100 at surface
height with its original Z and order an attack on UEB1301.

- For URA0401 use (112,28,68) and UEA0104 (124,24,84).
- For XSA0402 use (112,41,44) and the same UEA0104.
- For the rear contact change the aircraft to UEA0304
  (124,32,72). Keep XSA0402 at the same starting point.

On sim-82 the first two cases lose 101 states each from
beat 10. The rear contact loses 102 from beat 9. The [75
positive births](launch.tsv) cover 13 declaration keys. The
URA0401 request at tick 79 after target loss did not create
a projectile. Preserve the [controller masks](controllers.tsv).

The [landing](landing.tsv) first changes the contributing
controls at script tick 90, time 0.15 and phase 4.5.
Use [the clock](clock.tsv) and [duration](animation-timing.tsv).
All 21 active controls have constant contributions through
the clip. Compare the earlier [positive reads](access.tsv)
and the reference poses separately.

Admit the [two reference passes](admissions.tsv) before
running an installed edition. Check the full live interval,
every ordered entry, all states and views, the 5,334
registrations and scheduled checks. Decode eight-digit
words as binary32. Use [the firing rules](../../../changes/2026-12-28-beams-and-bindings.md)
for independent reconstruction. Outlet WXYZ is predicted.
XYZ and forward are observed. A dash marks an unavailable
or inapplicable field.
