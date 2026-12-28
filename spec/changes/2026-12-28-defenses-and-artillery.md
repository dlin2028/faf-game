# Fixed defenses, mobile guns and torpedoes

Apply the [V2 launch rules](../v2/README.md#weapon-queries)
and the [signed control table](../v2/weapons/controls.tsv).
Use the active detail-zero model, the indicated zero-based
parent and the signed binary32 XYZ and WXYZ. The [six
actions](../v2/actions/) use relative composition at priority
zero. Keep root contributions even for a constant channel.
Preserve independent surface, cargo and cover controls. Keep
each earlier edition reproducible. No change to native controls,
shot scheduling or random draws.

## Fixed weapons

[T241](../reference/fixtures/T241/method.md) uses independent
heading about positive Y then pitch about negative X. Apply
aim at priority 10 and recoil after aim at 11. UAB2204 uses
0 → Turret 1 → B01 7 → B02 10 → B03 11 → Barrel_Right 14 →
WepFocus 17. Its relative activation runs before aim. At the
first shot the measured 1.600000262260437 seconds yield
phase 48.000003814697266. Snap to frame 48. Holding the end
pose early changes the origin and signed direction.

For the return stroke test use rounded binary32 operations.
Let z be the signed scaled displacement and m the positive
step limit. Clamp to zero if m² ≥ z². Otherwise add
−z × (m / sqrt(z²)) to z. Round each intermediate product,
sum and quotient. This matters for XSB2302 during recovery.

## Mobile weapons

[T242](../reference/fixtures/T242/method.md) preserves UAL0205's
absent Turret. Use 0 → Fuselage_R 2 → Platform_R 8 →
Barrel_R 10 → WepFocus 14 with both axes on 10. Link
UEL0205 right exit 9 to 4, separately from the left.
URL0104 applies both controllers in sequence during the
air approach, then masks the ground controller. XSL0305
uses MainGun in both stances, including its return speed.
The second stance changes the projectile and timing.

### Charge callbacks

Two weapons create at WepFocus and also resolve charge
attachments in the firing callback. Use the [additional
bindings](../v2/weapons/auxiliary.tsv). A missing lookup
terminates the callback. Test both requests and the resulting
launch, keeping them separate in coverage counts.

* UAB2204 requests Turret_Right_Muzzle 16 below 14 and
  Turret_Left_Muzzle 18 below Barrel_Left 15 below 14.
  At tick 20, the first charge requests 16, 18, 16, 18. At
  21 the flash and projectile use exit 17. Keep the visual
  motion of the charge points independent. Their observed
  lookups require the bindings to exist before launch.
* UAL0205 binds a slaved Barrel_L 9 below Platform_L 5
  and Fuselage_L 1. Resolve Muzzle_R01 16 below 10 then
  Muzzle_L01 13 below 9. Neither label replaces exit 14.
  Check the first charge and launch separately.

## Strategic missiles

[T243](../reference/fixtures/T243/method.md) uses permanent
relative openings. Retain the independent moving cover of
each site. UAB4302 uses 0 → Turret 1, UEB4302 uses
0 → Turret_Muzzle01 4, URB4302 uses 0 → Missile_Attachpoint 5
and XSB4302 uses 0 → B01 7 → Missile_Attachpoint 8. Their
observed clocks first clamp on ticks 36, 32, 22 and 16
respectively. Compare at full extension against an incoming
missile. XSB2401 aims at a ground point from Attachpoint 5.
Keep the measured missing XSB4302 projectile model absent.

For XSB2401 and XAB1401 the numeric death declaration is
distinct from the actual entity request. The latter uses
owner anchor −2 and zero offsets. No demonstrated launch
uses muzzle 0 in those two cases. Do not modify an unrelated
model to satisfy that declaration.

## Naval weapons

[T244](../reference/fixtures/T244/method.md) exercises two
aircraft and three responding ships. Preserve both signed
zeros on the measured naval paths, including QZ of XES0102
slot 5 and XSS0304 slot 2. Count them separately from the
three position corrections. Keep other torpedo and defense
controls intact. On XSS0304 the existing deployment uses the
same local rotation at 2, so retain the corrected sign in
all 16 frames. The XES0205 tracker selects a target without
a muzzle request. Do not invent a projectile. A returned
destroyed handle alone does not establish a projectile birth.

## Artillery deployment

[T245](../reference/fixtures/T245/method.md) loads URL0401
AOpen for 501 frames spanning 16.66666603088379 seconds.
Include the contributing paths 0 → 2 → 4 → 28 and
0 → 2 → Turret_Fake 5 → Turret_Barrel_F_B01 8. Use the
[measured local controls](../v2/actions/url0401-aopen.json)
for the additional branch. It controls readiness. Only
28 supplies the firing point. Advance at 2.5 times speed,
clamp and hold. Test the transition from masked aim on
ticks 9–76 to enabled aim on 77. The request at 87 precedes
the first birth by 13 ticks. The local X controller at 8
turns at 30 degrees per second and settles at about
−30.56774 degrees on tick 98. Heading at 5 changes after
launch. Keep the [five other pitch bindings](../v2/weapons/auxiliary.tsv)
under 5 at 7, 6, 10, 9, 11, in that control order after 8.
Their controllers share the same rate. Only 8 supplied the
angle and wait. Preserve signed rest and independent visual
motion on the remaining five. Do not encode any trial tick
into the provider.

## Verification

Admit one new action and promote five previously checked
projectile models to observed loads. Preserve unused input
status elsewhere. Compare both writers. Run the 30 new
recordings, including the six already matching controls.
Check intermediate samples, projectile birth, velocity and
requested targets independently. Require all states, ordered
entries, views and checks through each cap. Repeat all earlier
focused recordings, AI, T114 twice, T03 and T07.
