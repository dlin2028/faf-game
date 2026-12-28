# Beam origins, aircraft bindings and defensive fire

Use the [weapon query rules](../v2/README.md#weapon-queries)
and [measured local controls](../v2/weapons/controls.tsv).
Preserve the signed binary32 XYZ and WXYZ on each contributing
slot, including the root. Resolve each slot only in the active
detail-zero model. Keep separate identity, role and query
records for children and for the shooting unit. Preserve
unrelated controls, independent surfaces and prior editions.

## Beam origin

The XSB2301 chain is 0 → Turret 1 → Turret_Barrel 3 →
Turret_Muzzle 4. Apply heading at 1, pitch at 3 and rack
recoil at 3 after aim. URB4201 uses 0 → 1 → 3. UAA0310 uses
0 → Center_Muzzle 13. Preserve its existing outer mounts.
Change only the emitter displacement below the carrier root.
Retain XSB2301's initial beam pose even while disabled. The
object is already observable on the creation beat.

Use the origin on the start-of-tick pose. An impact during
the next advance can already see different values on a fresh
socket read. Normalize the rotation on the beam separately.
Count enable transitions independently of firing requests and
impact callbacks. Check the [six weapons](../reference/fixtures/T233/method.md)
and [west-edge contact](../reference/fixtures/T236/method.md).
At X 112 both carrier translations give identical sampled world
origins. At X 2.75 the corrected initial outlet X rounds to
2.750000238418579. The first impact starts at X 2.783033609390259.
No placement or tick is an input to the model recipe.

## Aircraft

Check the [measured creation paths](../reference/fixtures/T232/method.md).
URA0401 has 41 slots. Use the following parent chains, with
positive Y heading then negative X pitch on the listed controls.

| Parent | Barrel | Exit order | Heading | Pitch |
| ---: | ---: | --- | ---: | ---: |
| 7 | 19 | 33 | 7 | 19 |
| 8 | 20 | 34, 35 | 20 | 20 |
| 9 | 21 | 36 | 9 | 21 |
| 10 | 22 | 37 | 22 | 22 |
| 11 | 23 | 38 | 23 | 23 |
| 12 | 24 | 39, 40 | 24 | 24 |

Use the [landing contribution](../v2/actions/ura0401-aland.json)
as a relative action on the 21 contributing slots. It spans
171 samples over 5.666666507720947 seconds. Each control is
constant within the action. Activation occurs after the last
observed shot. Do not use it to shift earlier launches.

XSA0402 has 12 slots. Slot 7 is the center exit. The two
forward guns use 10 and 9. The two aft guns use 6 and 8.
All five are direct root children. The center has no aiming
controller. Each gun applies both axes at its own outlet.
Neither aircraft has measured recoil. Verify lost-target
requests separately from positive births.

## Missile defense

UAB4201 uses 0 → Dome 1 → Barrel 4. Apply the [opening](../v2/actions/uab4201-aopen.json)
on just these controls. Its 91 positions span three seconds.
At rate 30 one tick traverses the whole interval. Clamp at
both ends. Keep fractional interpolation checks separate from
the observed endpoint transitions. UEB4201 uses 0 → 1 → 3 →
Turret_Barrel_B01 4 → 5. XSB4201 uses 0 → 1 → 2 → 4.
Its root selector is xsb4202. Preserve the XSB4201 rack
stroke and the native target offset on the incoming missile.

## Moving guns and naval launches

Use [the four moving gun paths](../reference/fixtures/T234/method.md).
DAL0310 has root DAL311 and outlet 4 under barrel 2.
UAL0202 uses 0 → 7 → 11 with both axes on 7. URL0202 alternates
7 then 6 below 2. XSL0203 has a positive stroke on 2, exit 6.
Keep the existing URL0306 pointer. Its eight firing callbacks
produced no projectile or muzzle creation request.

For [XSS0202](../reference/fixtures/T235/method.md) retain 15
slots. Slot 7 is a direct child. Use 1 → 4 → 11 and 10,
2 → 5 → 13 and 12, and 3 → 6 → 14. Use heading on the
first and pitch on the second joint of each branch. Do not
apply recoil. XES0307 uses torpedo exits 10, 8, 9, 7. Only
the sign of the zero final quaternion component changes at
10 and 9. All twelve earlier launch observations agreed.
Keep the other ports and both beam systems intact.

## Admission

Admit only the two new actions and one generated
projectile load promotion. Record the new read of the retained
shield collider. The pinned packages already supply the ellipsoid,
shield collider and sinker. Preserve their precedence. Recheck
all 18 ordinary recordings for the full admitted interval.
Compare the beam poses at the correct sample, projectile
births and first-step velocities separately. Recompute the
roster and require all prior exact registrations, states,
ordered views, scheduled checks and terminal outcomes.
