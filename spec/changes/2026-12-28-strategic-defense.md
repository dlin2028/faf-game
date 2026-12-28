# Fire an automatic strategic interceptor

Use the same release boundary as [torpedo defense](2026-12-28-torpedo-defense.md).
A reviewer checked the [T01 inputs](../reference/fixtures/T01/pins.tsv),
the [UEB4302 declaration](../inventory/attachments.jsonl) and
[selector lookup](../inventory/attachment-reference.tsv). Preserve
the five slots of UEB4302 LOD0. Use the vacant fourth child, index 4,
for `Turret_Muzzle01` under root 0. Leave the door on 1 and the
float on 3. Keep all authored visual work and the existing open action.

## Active launch point

The completed structure plays its opening once at rate 1 over 27
simulation advances. Both relevant channels are constant. The root
adjustment applies when the animator evaluates and holds through the
endpoint. The outlet does not travel with the door. Compose the
deployed point relative to the independent identity root. Use local
XYZ (2.034406066e−8, 0.1763013452, 4.676934395e−10) divided by 1.4,
WXYZ (0.7071065903, −0.7071067095, 3.090863032e−8, −3.09086019e−8).
Round each component once to binary32. At the test site the expected
height is 16.17630196. This covers the active defense. The unevaluated
point differs in height by about 0.00038 and remains outside this test.

## Activation and control

On the T113 field, seed 9821, hold both commanders. At tick 5 create
URS0304 on Water at (112, 12, 208) and UEB4302 on Land at (112, 16, 64).
Use identity headings, launcher held and automatic defense enabled.
After three advances grant one strategic round to the launcher and
one tactical round to the defense. Check both counts at 45. Enable
fire on the launcher and issue a single ordinary strategic order to
the site. Repeat with zero defender ammunition. Stop at 650.

The submarine uses its existing center outlet. The missile appears
at beat 76. The armed defense tracks it at tick 182, fires at beat
182 and has spent its round at tick 183. Both missiles disappear at
196. The site keeps all 3,800 HP. Sim-43 tracks the incoming missile
but fails to produce the interceptor, diverges at beat 182, misses
check 200 and loses the site. The empty reference and sim-43 agree.
The incoming missile disappears at 252, target health reaches zero
at tick 253 and the target disappears by 263. Require exact checks,
states, views and ordered entries on both recordings. Keep ammunition,
trajectory, timing and damage under engine and package control.
