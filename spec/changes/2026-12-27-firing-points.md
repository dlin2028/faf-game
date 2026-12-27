# Resolve live firing points for four FAF 3840 actors

Start from [sim-38](../reproduction/sim-38.md). Keep the same
[reader, writer, engine and mounts](../reference/runtime-inputs.tsv).
These changes concern four generated level-zero models and the two
actions named below. Keep the independent drawings, the normal rules
and every historical edition. Never select a point by map, command,
simulation beat, recording, or result.

## Evidence and conventions

On 27 December two specification reviewers independently of the implementer
verified the [T01 inputs](../reference/fixtures/T01/pins.tsv) and inspected
the selected level-zero controls, relevant actions, mounted unit
definitions, unit overrides, named weapon classes and common projectile
and recoil rules. [T06](../reference/fixtures/T06/access.tsv) establishes
model selection. Use [declared selectors](../inventory/attachments.md)
with the exact spelling and [measured slots](../inventory/attachment-reference.tsv).
Keep every confirmed absence. The [numeric constraints](../inventory/firing-constraints.json)
cover firing and aiming, including the supports required for composition.
No geometry, animation samples or game code enter the implementation.
The [T113 trials](../reference/fixtures/T113/findings.md) and
[T121 lookup study](../reference/fixtures/T121/findings.md) have different
coverage. Creation and successful name lookup alone do not establish fire.

Use XYZ in parent model units and scalar-first WXYZ. Write `f` for binary32
rounding, `e = 2⁻²²`. Round each local coordinate and quaternion component
after evaluation. Preserve residuals. An omitted rotation is identity.
Place the hull at zero with rotation (1−e/4, e/4, 0, 0) unless specified.
Scale URS0201 by 0.485 and the others by 0.05 once in the engine. Compose
the [rest frames](2026-12-27-attachment-frames.md#verify-the-correction)
before deriving inverse binds. During play use the current body pose,
yaw, pitch, recoil and action displacement in hierarchy order. Reject
a repeated or out-of-range index, a changed parent outside these chains,
a selector collision or an unexpected action length. Retain the authored
names for intermediate supports with no name consumer.

## URS0201

* ParticleGun uses 0 → 1 → 13 → 31 and 32. Read `cannon` for the yaw and
  pitch positions. Both tips have zero Y and the same reach. Use right
  X = f(half), left X = 10.25e − right X. Aim at 31 and fire 31 then 32
  together every 10 nominal ticks. Recoil moves 13 along local Z by
  −0.5 and returns at 0.625 after a tick.
* AAGun uses 0 → 5 → 17. The four corners of `aa` are the product of
  X (right, left) and Y (01, 02), with common Z and (1, −e/2, 0, 0).
  In that order use 36, 37, 39, 38. Aim at 36. Fire all four in order
  every seven nominal ticks, without recoil. The former two yaw parents
  at the tips lose changes in elevation.
* TorpedoL uses one rack at 11 with chains 0 → 11 → 30 and 0 → 9 → 29.
  For side i = 0,1 use base XZ and f(level) + i·e in Y. In hull axes
  the tip X is −f(tip X) on the left and f(tip X) + 8.5e on the right.
  Use tip YZ for both. Subtract the rounded base from this rounded
  destination. Join slope and the side residual for the tip quaternion.
  Water launch requires a qualifying surface or submerged target within
  45 and a forward arc of 10°. Request 30, then 29 after a nominal
  0.8 s delay, on a four-second cycle. There is no separate right gun.
* AntiTorpedoF uses `defense` mount, pivot, turret and fire. Front
  0 → 12 → 22 → 24 → 43 has rotations identity, (1, −e/4, 0, 0),
  (1, e, 0, 0), (1, −1.50995803×10⁻⁷, 0, 0). Rear descends from stern
  7 under 0, then 19 → 23 → 25 → 44. Use (7.54978871×10⁻⁸, −e/2, 1, −e/2),
  (1, −2.49332415×10⁻¹⁴, e, e), (1, 0, 0, −1.38780449×10⁻²²), identity.
  Aim targets include 0, 44 and 12 even while idle. Request 43 then 44
  together for qualifying torpedoes at 5–30.
* Free 7 and 19 from the landing gear. Keep six authored articulated
  legs with hip → knee → exhaust chains from the hull. In front,
  middle and rear order use left 4/16/35, 3/15/34, 2/14/33 and right
  10/21/42, 8/20/41, 6/18/40. Attach the rear wake to 7. Preserve
  the independent landing motion on these legs in the 71-frame,
  seven-second transform. Native activation uses rate +2 or −2.
  Neither action directly drives the firing tips. Water starts in
  T113 do not exercise the land motion.

Sources include CDFProtonCannonWeapon, CAAAutocannon, CANNaniteTorpedoWeapon
and CIFSmartCharge. Preserve the existing projectile rules.

## UAS0304 and XSS0302

UAS0304 hull X rotation component is 8.42936956×10⁻⁸. In order 01–05,
place slots 7, 6, 2, 5, 1 under 0 using the common X, f(level) + rise·e
and reach. All use (½−e/4, −½−e/4, −½−e/4, −½+3e/8).
AIFMissileTacticalSerpentineWeapon cycles the first four racks at nominal
100-tick intervals under sustained fire, resetting a partial sequence
after 30 idle seconds. The last outlet is a separate counted manual weapon.

Keep the XSS0302 lowercase root. Use these chains under it.

* For deck gun i = 1,2,3 use i → i+7 → i+18 and row i in each array.
  Only aft yaw deviates from identity, with quaternion
  (1.46999841×10⁻¹⁴, 7.54979013×10⁻⁸, −1, 1.94707184×10⁻⁷).
  Forward outlets use (1, −e, 0, 0), aft uses
  (1, 1.06071601×10⁻³⁷, −9.47312331×10⁻¹⁶, −1.11971094×10⁻²²).
  Fire singly on a nominal 40-tick cycle with local Z recoil −4.
* Use `air` row one for left 5 → 12 → 23,24 and row two for
  right 7 → 14 → 27,26. Left yaw is (0.707106709, 0, 0.707106829, −0),
  right is (0.707106769, −a, −0.707106769, a), a = 5.76011701×10⁻⁸.
  Use `inner` for each Muzzle02. Add (span, 12e, 0) to each rounded
  Muzzle02 for its partner. Outlet rotations are (1, 0, −2⁻⁹⁷, 0)
  left and (1, 0, 0, e) right. SAAOlarisCannonWeapon fires both
  outlets on each side in the indicated order without delay, radius
  40 and nominal 11-tick period. Recoil applies to the pitch rack
  with goal −2 Z and return speed 10 after one tick.
* Tactical missile defense uses `intercept` for 4 → 11 → 22 and
  6 → 13 → 25. Reuse the two yaw formulas with a = −2.5288108×10⁻⁷
  on the right. The left tip uses (1, −e, 0, 0), right uses
  (1, 1.69169041×10⁻¹³, e, 3e). Each is an independent single outlet,
  radius 31 without recoil. InainoMissiles uses `strategic` for 17 and
  18 directly under the hull with (0.707106531, −0.707107008, 0, 0).
  Both are counted manual racks with a three-second charge.

## XEA0306

Use u = 2⁻²⁰ model units for the gunship positions only. In order
front left, back left, back right, front right, the deployed gun
frames are as follows. The right two words of a chain are the
turret, which supplies both aim axes, and the barrel, which supplies
the aim reference. Each of the six ordered outlets is a separate rack.

| Chain | Ordered slots 01–06 |
| --- | --- |
| 0/4/7/13/21 | 104, 100, 105, 102, 101, 103 |
| 0/4/6/12/20 | 94, 95, 96, 97, 98, 99 |
| 0/5/9/17/22 | 111, 110, 108, 107, 109, 106 |
| 0/5/10/18/23 | 112, 113, 114, 115, 116, 117 |

Take turret X by side and YZ by front or back. For sign s = +1
left or −1 right, with a = lean, set rotation to
(0.707106888, −a, s·0.70710665, −s·a). Use the corresponding
barrel and alignment. For each child, add depth to the third
component of the offset before conversion by u. Use direction for
all six rotations on that barrel. TSAMLauncher fires sequentially,
with a 0.2 s charge on entry and nominal three ticks between ready
shots. Partial cycles reset after a second idle. Air range is 50.
Yaw centers on +90° left and 270° right with 90° travel either side.

For the plasma channels use left 0/4/8/14/91 and right
0/5/10/19/25/119. The turret uses side X and common YZ with no
barrel. Each sole outlet uses its tip and (1, tilt, 0, 0).
TDFHeavyPlasmaCannonWeapon aims and fires from that outlet. Each
shot does 15 damage, with five nominal ticks between shots, no
recoil, a 25-unit range and no airborne targets.

The supports before the turrets are neutral at rest. The deployed
rotations apply during unfold. The original supports occupy slots
used for transport in the independent model. Keep all working
transport hooks unchanged. Combine each support displacement into
the translation of the corresponding turret under the hull. This is
exact at rest. It can round differently in motion. Leaving the turret
at rest during the entire action is a useful negative control.

On completion the action plays forward at unit rate, 41 frames in
f(4/3) seconds. Use `extension` in model units. Take left and right
horizontal travel from `across`. Use `aft` along Z for the two rear
anti-air turrets and `forward` along Z for both plasma turrets.
Independently ease from negative travel to zero. For normalized time
t, use the clamped cubic 3x²−2x³ on x = 2t for X, (t−0.35)/0.5
for rear Z and (t−0.225)/0.55 for forward Z. Retain the authored
panel action. Do not extract animation samples. The landing action
does not drive these weapons. Apply descent of the aircraft itself.
This approximates the unfolding time profile and omits small residual
motions. Check the first shot separately from later volleys.

The first comparison with the six turret tracks recovered all but
41 air and 42 land states on the two live trials. Even after the
weapon positions settled the directions differed. Two specification
checks confirmed that all 45 functional points participate in the
action. The eight intermediate supports end at exact zero identity.
[Relative playback](2026-12-27-relative-playback.md) through the pinned
CAnimationManipulator can change an orientation even for a fixed channel.
Drive all 37 deployed points on the independent design. Hold the hull,
four barrels and 26 outlets at their specified local rest frames,
with the six turret tracks above. Test air and land again. Reject a
change that loses agreement after deployment.

## Acceptance

1. Use [T113](../reference/fixtures/T113/method.md) clean recordings
   36, 40, 44 and 48 through beat 220. Fix the simulation, reader,
   field and replay. Compare sim-38 and the replacement to independent
   reference reads of the same commands. Require the entire ordered
   entry list, state and view per beat and all computed checks for a
   match. Compare against the recording's embedded reports separately.
   Preserve cargo cases 12 and 14 and test both hold arms when isolating
   autonomous shots. Reject new runtime warnings or unresolved selectors.
2. Exercise UAS0304 at a surface target between 15 and 256 for more
   than 310 ticks. Check progress through 02 and 03. Exercise both
   XSS0302 sides against an aircraft within 40. Count projectile births
   and damage separately. Record any unexercised manual or defensive
   weapons as such.
3. Recheck [T114](../reference/fixtures/T114/method.md), including
   the previously matching fourth field. Reject any loss of matching
   live entries. A successful combat trial does not clear a walking
   discrepancy. Verify the standalone package before publication.
