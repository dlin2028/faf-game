# T229 · Surface and air targets

Use the [T228 conditions](../T228/method.md) with no spotter.
Place the shooter on Water at (112,12,172). Hold both actors
for three ticks after creation. Use one of two contacts.

- UES0203, URS0203, URS0103 and XSS0103 attack UES0302
  at (134,12,172) on Water. Stop at 180 for the submarines
  and 130 for the frigates.
- URS0103air, XSS0103air and UAS0102 use automatic fire
  against UEA0104 at (120,24,190) on Air. Move the target
  to X 104, Z 190 at surface height. Stop at 130.

The [204 direct calls](launch.tsv) exercise all 15 named
T16 outlets in this set and both additional submarine guns.
The first losses on sim-81 are torpedoes at beat 10. URS0103
turned the wrong way with the old rear frame and fired at
14. The reference first fires from the rear at 24. UAS0102
loses the target on the last two calls. Both still emit.

Use [controllers](controllers.tsv) to select masks and
[recoil](recoil.tsv) for per-rack return distances. The
priority and composition order are inferred from the model
and checked against the observed poses. The [reads](access.tsv)
include three newly confirmed projectile loads.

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
