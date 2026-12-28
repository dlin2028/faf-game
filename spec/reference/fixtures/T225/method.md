# T225 • Direct and anti-air batteries

Repeat the [T224 setup](../T224/method.md) through beat 220.
Replace the actors as below. Place after five ticks with held
commanders and allow three ticks before giving the orders.
Use the [admissions](admissions.tsv) to identify the recordings.

- For direct fire place UEB2301 at (112,16,64), a UEL0105
  spotter at (104,16,92) and a UEB1301 supply at (87,16,55).
  Fire at the opposing UEB1301 at (112,16,96).
- For air contacts place UEB2304 at (112,16,80). Move a hostile
  UEA0107 or UEA0104 from (120,24,94) toward (104,94) in XZ.
  Allow native targeting. A missed opportunity can return no
  projectile. On the first contact this occurs on the sixth
  call at tick 22. On the heavy contact the final call at tick
  59 sees zero target health.

| Trial | First difference on sim-80 | Unequal states | Failed checks | Projectiles |
| --- | ---: | ---: | ---: | ---: |
| UEB2301 | 11 | 114 | 4 | 39 |
| UEB2304 | 12 | 17 | 0 | 5 |
| UEB2304 heavy | 13 | 34 | 1 | 11 |

Reference writes and ordinary reads agreed. The observers
preserved the live states, checks, views and ordered entries
on both providers. The [launch table](launch.tsv) retains all
positive reference shots. Binary32 words follow XYZ and WXYZ
order. The pre-creation muzzle rotation is computed. XYZ,
forward and projectile pose and velocity at return and at the
next poll were measured. The [recoil](recoil.tsv) begins on
the next sample after a salvo. At the observed shot times the
rack has recovered. TDFGauss02 uses the TDFGauss01 model.
[Confirmed reads](access.tsv) add the anti-air missile model
to those known to load. Neither gun used an action.
