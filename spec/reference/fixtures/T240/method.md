# T240 · Gunships and a transport

Use the [T237 procedure](../T237/method.md) through beat
110. At tick 5 create the shooter at (112,26,73), enemy
UEB1301 at (112,16,92), passive enemy UEA0304 at (117,32,84)
and friendly UEL0105 at (104,16,91). For XSA0202 put the
shooter at (112,34,44) and UEA0304 at (116,34,66).
After three ticks release the shooter and move UEA0304 to
surface X 100, or 99 for XSA0202, with unchanged Z. Attack
the structure except for the two air cases, which attack
UEA0304.

Verify the [admissions](admissions.tsv), [inputs](access.tsv)
and [219 creation calls](launch.tsv). Apply the [controller
masks](controllers.tsv) at the active socket. Use the measured
[paired angles](paired.tsv) for the XRA0305 lower barrels,
including the right branch's torso contribution. The two
[recoil sequences](recoil.tsv) and [26 readings](stroke.tsv)
check both branches between shots. All 17 downward launches
have a separate projectile orientation. Suppressing recoil
leaves the launch origins unchanged and alters 107 intermediate
samples in the full observed run.

Sim-83 loses 490 states and 11 checks across six contacts.
The comparison cap excludes shutdown padding.
