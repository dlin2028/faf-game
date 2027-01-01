# T714 · XSL0101 visibility and weapon control

Use the [T306 weapons](../reference/fixtures/T306/weapons.tsv) and
the [attachment inventory](../v2/attachments/README.md) to exercise
XSL0101's automatic LaserTurret. Its range is 0 to 19 map units. The
named Turret_Muzzle is at slot 8 under 4, 1 and 0. This case concerns
the normal buildable scout. Registration alone does not establish
a build route for SRL0310.

A specification review of the pinned FAF 3840 control logic found
that bit 8 (RULEUTC_CloakToggle) starts set, leaving the gun available.
Clearing it requests hiding after 1.5 seconds stationary outside
an attack. Hidden operation uses cloak and radar stealth, requests
gun disablement and scales vision and radar radii by 0.8. Setting
the bit again or starting motion can reveal the actor. Measure the
actual timing, including reactions to an explicit attack. Do not
substitute a toggle, requested enablement, aim state or damage for
a confirmed projectile.

## Reproduce

Use seed 714, match seed 9821 and the flat Actor Lab field. In each
pair run the ordinary script first and then add observations only.
Keep the commanders held. At script tick 5 use the usual held
URB1201 at (24,16,124) and a held XSL0101 on Land at (64,16,96)
facing east. At 30 place a held UAB0101 on Land at (76,16,96)
facing north. At 36 allow fire and explicitly order the scout to
attack this target. Keep the [ground target](2027-01-01-air-direct.md)
observer. Sample target health at 31, 35, 40, 60, 80, 100, 150 and
198. Stop markers at 199 with a simulation cap of 200.

| Branch | At 6 | At 32 |
| --- | --- | --- |
| visible | leave bit unchanged | no order |
| hide | clear bit | no order |
| reveal | clear bit | set bit |
| move | clear bit | move to (64,16,100) |

Keep requested actions in both scripts. On the probe record the
actual bit, cloak, radar stealth, vision and radar radii in map
units, motion and attack state every script tick after inputs from
5 through 198. Record observed enable requests where exposed.
Use the reported runtime mount count. At each creation call
capture target identity, aim point, body XYZ and WXYZ, muzzle
position, the source and target chains' world XYZ and forward,
and actual births with position, WXYZ and initial velocity. Convert
Lua XYZW to WXYZ. Keep exact available local transforms and note
unobserved channels and rotations. Never infer a slot's complete
orientation from one vector.

Require original writer and reference reader agreement. Compare
installed sim-131 to the reference through every live state, view,
scheduled check, ordered entry, marker and result. Check ordinary
against observed on each side with only probe rows excluded.
Report strict tails and any missing observations separately.
Reject altered schedules, a stale actor or path, malformed toggle
or intel records, and unexplained dropped or moved shots. Compare
the visible and hidden pairs first. Stop and isolate an ordinary
live divergence before extending the case. A capped comparison
cannot establish an end-of-match result or public interoperability.
