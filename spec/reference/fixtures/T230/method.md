# T230 · Moving Seraphim guns

Repeat the [T228 ground contact](../T228/method.md) with
XSL0103 and XSL0201 at (112,16,42) on Land, the UEB1301 at
(116,16,82) and the spotter at (104,16,82). Stop at 220.
Both shooters have residual motion when they first release.

On sim-81 the first state difference occurs at the first
projectile. XSL0103 fires six times from 64 through 209 at
29-tick spacing. XSL0201 fires eleven times from 86 through
216 at 13-tick spacing. Compare the [17 launches](launch.tsv).
All starts have zero slide. The first rack returns to zero at
age 25 and the second at 12. Only the second preserves the
socket rotation at launch. Neither shooter reads an action.
The spotter action does not control these weapons.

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
