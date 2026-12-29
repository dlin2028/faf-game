# T429 · Active aim and firing requests

The [T428 S48 beam](2026-12-29-hover-beam.md) established a live
XSL0402 consumer. Use the same signed local rows for slots 0 and
15 and the [V2 roster](../v2/attachments/roster.tsv) scale
`3dcccccd`. Resolve the current body, then 0, then aimed Muzzle
15. Keep rest, post-aim, world pose and direct beam measurements
separate. The previous body does not reproduce the S48 read.
The T306 and V2 static paths alone do not prove a live binding.

## PhasonBeam pilot

Use the T113 flat field and seed 9821. At tick 5 spawn one
army 2 URL0001 on Land at (118,16,120) with identity rotation
and hold fire. Then create one army 1 XSL0402 at (112,16,112)
on Land with identity rotation. Keep both initial commanders
passive. The actor enters autonomous operation on creation.
Do not issue an attack or change the actor's fire state.
The unique nearby opposing land target at distance 10 lies
between the weapon limits 5 and 20. Record any ground fallback.
This directly created unit exercises the beam, leaving the
preceding XSL0401 loss and replacement sequence to S48.

Compare target health and survival each script tick through
98, close at 99 and compare complete states through beat 100.
Both arms share spawns and commands. The probe observes weapon
1, label PhasonBeam, and its existing first beam. A pre-existing
beam object can be disabled. After normal PlayFxBeamStart, check
the requested selector, enabled state, current target if any,
beam endpoint 0 and WXYZ if directly readable. Observe beam
OnImpact with its actual target and the target's OnDamage
source and amount. Preserve original calls and returns. Do not
require a weapon instance end callback. It can be bypassed.

Sample the body and numeric control chain on ordinary script
boundaries in the probe and on actual starts. Use 17-digit
decimal components, Lua XYZW converted to signed WXYZ, exact
world XYZ and forward for each parent, and the requested named
position when supported. Dashes denote unavailable components.
Reject an invalid plan or broken numeric sequence. Distinguish
unavailable hooks, disabled requests, absent impacts, position
differences and missing observations. Credit an active beam
only for a matching binding and enabled start, and a targeted
impact only for a positive collision on the controlled target.
Never credit activation from a point sample alone.

Require both provider model reads, ordinary and probe agreement
within each provider, ordered markers, live states, checks and
outcomes. Report the first unequal input and operation. Keep
coverage of an observed request separate from an exact result.

## Test artillery

T306 registers UXL0021 and [T02](../reference/fixtures/T02/registry.tsv)
registers TestProjectile01. The V2 unconfirmed model path is
`/units/uxl0021/uxl0021_lod0.scm`. The root label UEL0103
does not establish that actor. Require the actual runtime ID
and the model read before counting a test of UXL0021. Scale
the [signed V2 XYZ](../v2/attachments/controls.tsv) once by
`3dc28f5c` and retain WXYZ. Follow slots 0, 1 Turret, 2
Turret_Barrel and 3 Turret_Muzzle. Check each path component
through aim and projectile creation. A returned projectile
can be absent even after the selector was requested.

Use `aimArtillery` on the same field with the URL0001 target
at (117,16,119) and the shooter at (112,16,112). This is
inside sight 10 and the declared MainGun range of 5 through 30.
Use guarded direct creation, report unavailable or failed
creation and keep the actor on hold fire until 8. At 8 set
normal fire and issue an attack on this target. Close markers
at 149, compare through 150. Observe the actual selector,
target identity and signed slot chain before delegating
CreateProjectileForWeapon. Immediately sample any returned
projectile XYZ, WXYZ and velocity. Retain the observed health
and impacts separately from launch evidence.

## URL0401 boundary

The screened T252 names on the six B03 chains end at 23, 21,
22, 18, 19 and 20 in letter order A to F. The corresponding
B02 terms are 17, 15, 16, 12, 13 and 14. The reviewed winning
behavior supplies none of these arrays to a projectile creation
or recoil call. The [T245 case](../reference/fixtures/T245/method.md)
already exercises slot 28 along 0/2/4/28. The B01 decorative
pitch controllers under 5 are different operations. Preserve
these structural leads without giving them firing credit.

## Pilot evidence and corrections

The original input and installed sim-97 both read the declared
actor models in both arms. The probes leave the live streams
and common markers unchanged within each provider. The two
beam jobs first differ on state at beat 5, with the first
probe difference at tick 5 in root forward X. Preserve T428's
two signed local controls at 0 and 15. At 6 the observed current
body XYZ is (112,18.5,112), WXYZ (0.98768699169158936,0,
0.15644286572933197,0). The first enabled beam exit must be
(112,20.299999237060547,112) with beam WXYZ
(0.91892147064208984,0.095587015151977539,0.3806297779083252,
−0.03959343209862709). The installed exit Y is 18.580099105834961.
The earlier disabled beam sample at 6 is a separate observation.
All 25 reference starts are enabled. Five return the target ID
at start. Of 51 impact notifications, 12 report the actual unit
and 11 lead to shooter-attributed damage events of 1,000.

UXL0021's actual model is confirmed by both positive original
reader paths. The two artillery jobs first differ in state
at 18, after a tick 5 difference on root Y. Apply these
V2 unscaled binary32 XYZ WXYZ locals exactly, retaining the
root label UEL0103 and the numeric hierarchy on UXL0021 only.

| Slot | Parent | Local words |
| --- | --- | --- |
| 0 | −1 | `00000000 3fc578a5 00000000 3f7fffff 33b504f3 00000000 00000000` |
| 1 | 0 | `b229eb0c 3f90cff1 be67b30b 3f800000 00000000 00000000 00000000` |
| 2 | 1 | `330d6332 3f16aafe 3f40cb9c 3f800000 00000000 00000000 00000000` |
| 3 | 2 | `b2b79644 b367a4c7 4008c3ed 3f800000 b4800000 00000000 00000000` |

Apply scale `3dc28f5c` to XYZ, preserving each quaternion.
Use ordinary yaw on 1 and pitch on 2. Retain slot 3's local
rotation. No clip was observed on this path. At the first
launch the unchanged body (112,16,112) faces identity. At 18
the signed root Y is 16.146560668945312. The exit and returned
projectile XYZ both equal (112.14120483398438,16.422893524169922,
112.17286682128906) and the projectile WXYZ equals
(0.91028904914855957,−0.27364388108253479,0.2978242039680481,
0.088280878961086273). Immediate velocity is zero. The installed
first launch occurs at 19 with XYZ (111.99250793457031,
16.076095581054688,112.01950836181641).

The reference records seven births and six actor-source damage
callbacks of 120 at 33, 53, 73, 93, 113 and 133. A separate
callback at 33 has source 268435456 and amount 1. No seventh
120-point hit was observed before the cap. Compare target
health separately. Neither clock nor local aim quaternion can
be inferred from a forward vector alone.

## Repeat and compare

Generate into fresh directories. Follow the standard [paired
run protocol](../../tools/differential/README.md). Keep the
original native inputs private. The reviewed work root contains
`phase429`, its `uxl0021` subdirectory and the existing candidate
runs under `qualification27/differential`. Recheck these without
launching another recording.

```powershell
node tools/differential/main.mjs plan --family aimPilot --out ../checks/qualification27/differential/aim429
node tools/differential/main.mjs plan --family aimArtillery --out ../checks/qualification27/differential/aim429a
node --test tests/differential-aim.test.mjs
node tools/differential/aim-check.mjs ../checks
```

The two isolated corrections recover 458 different live states
and 10 scheduled checks across the four jobs. Both layers recover
the ordered markers, all through-cap entries, views and outcomes.
No scheduled reports are missing. These are diagnostic results
on sim-97. Reader tails still differ and are outside the live
window. The 25 beam starts and 50 enabled periodic readings
all have the corresponding numeric source XYZ. Preserve signed
beam WXYZ separately from slot forward. Reapplying a rotation to
the canonical axis need not reproduce every forward bit.
