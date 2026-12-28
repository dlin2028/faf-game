# T224 • Seven tactical launches

The [weapon audit](../T223/method.md) found six missing names
on URB2108, UAB2108 and XSB2108. UEB2108 has the right name
and an incorrect local pose. T16 used it in cases 003 through
007. All four attack recordings first differ at a launch.

| Launcher | First difference on sim-80 | Unequal states | Failed checks | Stop |
| --- | ---: | ---: | ---: | ---: |
| URB2108 | 38 | 383 | 8 | 420 |
| UAB2108 | 39 | 182 | 4 | 220 |
| XSB2108 | 33 | 188 | 4 | 220 |
| UEB2108 | 43 | 112 | 3 | 220 |

Use the [case 40 field](../T113/inputs.tsv) at seed 9821 with
focus −1 and view 0. Hold commander fire. After five ticks place
the launcher and UEB1301 at the positions in the [contract](../../../changes/2026-12-28-weapon-paths.md).
Wait three ticks. Grant four rounds to URB2108 or one to the
other launchers and issue one tactical order per round. Compare
through the stop beat. The [admissions](admissions.tsv) bind the
recordings and ordinary results. Two private reference writes,
ordinary reads and separate diagnostic reads agreed on live
states, scheduled checks, views and ordered entries.

The [launch measurements](launch.tsv) give the muzzle XYZ and
rotated positive Z immediately before creation, then projectile
XYZ, WXYZ and velocity at return. Instantaneous velocity here
does not establish speed on the next tick. [Clocks](clock.tsv)
distinguish the earlier script poll from the actual callback.
The 1,048 polls and 2,291 point samples agree with the reference
composition. UEB2108 had a matching unpack clock but differed on
all 212 sampled poses on sim-79. The first new action read occurs
on UAB2108. The other new action is XSB2108. See the [reads](access.tsv)
and [new timings](animation-timing.tsv). T23 already covers UEB2108.
XSB2108 launched without a separate projectile model read.
