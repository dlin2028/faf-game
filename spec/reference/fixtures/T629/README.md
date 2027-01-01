# T629 · Countermeasures and torpedoes during XRL0403 activation

Generate [both scripts](../../../../tools/differential/wake-observe.mjs)
under the [activation specification](../../../changes/2027-01-01-underwater-activation.md).
Use the [paired runner](../../../../tools/differential/README.md) on T113 flat with
seed 9821 and limit 206. Preserve the [recordings](reference.tsv) privately.

```powershell
node tools/differential/main.mjs plan --family undersea --out $cases
node --test tests/differential-undersea.test.mjs
```

The URL0309 builder starts in Water at (112, 12, 177) at script tick 5.
At 10 it builds XRL0403 at (112, 4, 192). Both build checks succeed.
Use build rate 10,000 and the resources in the generated scenario.
The new unit appears on Seabed at 12. At 71 its fraction reaches 0.95
and UEB2109 appears in Water at (112, 12, 215). Both units fire at will.

## Held, advancing and released poses

Group 342 holds time zero at the first sampled tick 15 and at 69–73.
Construction completes at 74. The controller advances from time zero
at rate +1. The last active sample at 124 has time `409ffffb` and frame
`4315fffb`. The actor is unselectable from 74 through 124. At 125 the
animation is absent and selection returns.

Join each of [217 clock records](clocks.tsv) to the [52 distinct poses](stages.tsv)
using representative tick and slot. Reconstruct [the controls](controls.tsv)
in root-first order using the measured [151-key channels](channels.tsv).
Use binary32 time times 30 for the phase. Join each interpolated key
with the inverse unscaled rest, scale the delta translation by `3d6978d5`,
then compose it with scaled rest and the parent world transform.
Root 0 contributes to every launcher. Slot 24 has no exit track.
Leave all five existing tracks in place. No separate aiming or recoil
term is needed to reproduce these measurements.

The [4,123 XYZ and forward readings](observations.tsv) include the held
and released states. Observations are numbered from one. Sample 0 is
periodic. Signed serials identify entry and return in that order.
Intermediate world rotations are derived. [The 36 live returns](launch.tsv)
include measured XYZ and WXYZ, converted from Lua XYZW, and zero velocity
at callback return. Later velocity is unobserved. Using the previous
tick's phase misses all 22 active births.

At 78 weapon 4 fires from slots 32 down to 27 at an incoming projectile.
Weapon 3 begins at 80. At 158 its four requests return no live projectile
before six further weapon 4 launches. Preserve all 40 requests.
The [coverage table](coverage.tsv) keeps those four calls separate.
The first point discrepancy is slot 25 at 15. The first different birth
is slot 32 at 78. At 80 slot 26 has equal XYZ and unequal WXYZ.

## Native isolation

Each [pair](arms.tsv) has 207 live states and views per recording, five
scheduled reports, 4,334 ordered entries and 198 common markers. The probe
includes 4,801 markers. The baseline first disagrees on health at tick
112 with 110,000 on sim-122 and 109,820 on the reference.

| Changed slots | Unequal points | Unequal births | First unequal state | Unequal states | Failed checks | Unequal entries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| None | 1,691 | 21 | 78 | 129 | 3 | 1,726 |
| 27–32 | 1,085 | 15 | 80 | 69 | 1 | 383 |
| 25–26 and 33–41 | 606 | 6 | 78 | 129 | 3 | 1,547 |
| 25–41 | 0 | 0 | None | 0 | 0 | 0 |

The [fixed-input projection](projection.tsv) predicts the observed
[slot counts](points.tsv) and [birth comparisons](births.tsv).
Ten of the 21 unequal births differ only in rotation. Check the
[retained model and generated action](pins.tsv), [reference loads](loads.tsv),
[candidate reads](reads.tsv) and [layer identities](layers.tsv).
The [native streams](streams.tsv) retain eight and nine different views
after playback in the combined pair. No terminal result was observed.
