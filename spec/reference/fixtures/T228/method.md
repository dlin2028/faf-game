# T228 · Eight aircraft

Use [Actor Lab case 40](../T113/inputs.tsv) with seed 9821,
focus −1 and view 0. Stop at 220. Hold both commanders. After
five ticks create the listed shooter at (112,26,42) on Air.
Create the target for army two and a UEL0105 spotter for army
one. Hold all three for three ticks. Enable the shooter and
attack the unit after issuing the specified target order.

- For UAA0102, URA0102 and XSA0102 use UEA0107 (116,24,82)
  on Air and the spotter (104,16,82) on Land. Move the target
  to (100,16,112).
- For XRA0105, URA0103, UAA0103, UEA0103 and XSA0103 use
  stationary UEB1301 (116,16,96) and spotter (104,16,90)
  on Land.

The first three aircraft diverged at beat 46 on sim-81. The
ground attacks first diverged at 47 except XRA0105 at 57.
The [163 launches](launch.tsv) preserve both weapons on a
single tick and separate direct releases from later children.
UEA0103 reports a different target point on six of its eight
releases. Compare both target columns. The [model reads](access.tsv)
confirm two load promotions and two existing loads.

Match [both reference admissions](admissions.tsv) before
comparing an installed edition. Require statuses 0, all
5,334 registrations, all live states, ordered entries, views
and scheduled checks. Use the ordinary reader without the
diagnostic observers.

For the functional check, decode each eight-digit word as
binary32. Read [the control rules](../../../changes/2026-12-28-air-sea-fire.md)
and use the callback body and weapon pose. A dash marks an
unavailable value. Muzzle XYZ and forward are observed.
Muzzle WXYZ is predicted. Birth and next samples are separate
native projectile observations.
