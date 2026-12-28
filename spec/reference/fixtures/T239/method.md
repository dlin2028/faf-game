# T239 · Linked aircraft controls

Use the [T237 procedure](../T237/method.md) through beat
130, except DAA0206 through beat 100. Hold the commanders.
At tick 5 place a ground-attack shooter at X 112, Z 42,
enemy UEB1301 at (116,16,96) and friendly passive UEL0105
at (104,16,90). Shooter Y is 26, except 28 for DAA0206 and
34 for DRA0202. In the four air trials set Y to 34, replace
the structure with a passive UAA0303 at (116,34,66) and
put the scout at (104,16,82). Three ticks later release the
shooter and order an attack. First send the air target
toward (104,16,89) when present.

Match the [admitted repeats](admissions.tsv) and [actual reads](access.tsv).
The [174 launches](launch.tsv) cover 19 weapon, rack and
muzzle keys. Target offsets for UAA0303 are (0,0.15,−0.2)
in its local frame. XSA0203 selects Target01 on the left
and Target04 on the right. The [ordinary aim readings](controllers.tsv)
and [paired readings](paired.tsv) use radians for measured
angles. URA0203 uses torso, right and left controls in that
order. DRA0202 uses anti-air then ground.

All birth targets matched the weapon target and all initial
velocities were zero. At the next poll the velocity differed
from the change in position on 24 calls. Preserve the direct
measurements. Tick 131 readings after URA0203 shot 25 and
XSA0203 shots 41 and 42 are diagnostic only. Sim-83 loses
524 states and 11 checks across the ten live intervals.

### Relative rack rotation

Use the two prior DRA0202 controller readings, including the
enabled controller without a target. Form the previous local
rotation of 8 by applying the first heading and negative pitch
then the second heading and negative pitch to its bind rotation.
For each active axis column i and bind axis column j take
their dot product Cij. Round each operation in binary32. For
j = 0 sum X then Y then Z. For the other columns sum Y then
Z then X. Let t = (C00 + C11) + C22. On the observed positive
trace branch let r = sqrt(1 + t) and a = 0.5 / r. Use local
WXYZ [r / 2, (C12 − C21)a, (C20 − C02)a, (C01 − C10)a]
without normalizing again. Other branches were unobserved.
Keep 5 and 6 directly under the root. Apply their own rest
translations. The first ground burst makes four calls at 5
then four at 6. The air burst alternates.
