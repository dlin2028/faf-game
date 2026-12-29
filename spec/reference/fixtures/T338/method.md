# T338 | Stationary land fire

## Screen

sources.tsv pins the T306 registered fields, V2.1 weapon tables and
the original packages used read-only for missing functional facts.
Use spec/reference/fixtures/T306/pins.tsv for the ordinary mount
and tool identities. Unit declarations resolve from units.nx2 over
units.scd. Control behavior comes from the corresponding unit scripts
and the FAF 3840 unit, weapon, projectile and beam classes in lua.nx2.
The additional launch columns are declared values. Actual activity
requires an observed call. No live run is implied by a screen decision.

Join decisions.tsv to the 642 T306 weapons by id/index0. The key
uses id and one-based weapon number as in spec/v2/weapons. Labels
agree after normalizing blank to dash. For an ordered list select
declarations.tsv keys starting with key plus slash and sort by numeric
rack then numeric muzzle. Preserve duplicates. Resolve each model,
kind and selector in pairs.tsv for refSlot and refPath. Use V2.2
controls.tsv by model key and numeric slot for exact local transforms.
Separate declaration, prior selector query and observed launch.
Selector class repeated takes precedence over racks and muzzles.
An absent selector fails on the reference model. An unverified one
does not establish a slot. The prior field joins queries.tsv by exact
declaration keys. Call means selector observed, birth means a launch
record exists. Shared means more than one weapon number matches the
selector. Beam setup and pose are distinct from a firing event.

actors.tsv covers 675 IDs including 391 unarmed. Choose the first
decision below present on the actor and retain every one-based mount
in that class. Other mounts remain in decisions.tsv. This orders tests
only and makes no change to weapon priorities.

* Pilot and single cover 25 one-mount base units. Require verified Land
  spawn, ordinary ground motion or structure, attack capability, direct
  fire, actual projectile definition, positive damage and rate, no
  manual, death, suicide, dummy, overcharge, beam or special trigger.
  Require XEL0305 allowed by only/disallow and ground layer. The chosen
  distance of ten is strictly inside minRadius/maxRadius and the
  attacker's registered sight circle. Eight pilot actors are listed in
  pilot.tsv. The other 17 use the same screen and have max radius 37.
* Isolated covers 15 direct mounts with long range, command behavior,
  competing labels or specialized charging. Use one group per trial
  where another legal target lies within any acquisition radius.
  Keep the airborne and water-only labels inactive by target selection.
  DRLK001 and URL0104 can suppress ground fire during aerial acquisition.
  URL0001 has a dummy first label. Its ordinary gun is weapon 2.
* Paired marks 14 direct mounts on seven units with another potential
  source of ground damage. Observe every mount in its original state.
  Include URL0303 weapon 2, XSL0303 weapon 3 and UEL0401 weapons 1–4
  as possible co-firing indirect sources. URL0203 uses Rocket and
  Bolter on land and switches to its torpedo underwater.
* Beam marks eight land-source leads. A beam setup query can happen
  without activation. Measure the actual muzzle request, transition
  to enabled, impact and end separately. UAL0401 eye trial distance 36
  keeps the two 30-range tractors outside contact. URL0001 weapon 6
  requires MicrowaveLaserGenerator. A painter or tractor does not
  establish ordinary beam damage.
* Conditional covers preset, overcharge, anti-shield, hide/reveal,
  charging and alternate-mode controls. DAL0310 needs a shield-specific
  scoring rule. XSL0101 can disable the gun while hidden. XSL0305
  starts with SniperGun disabled. XEB2306 declares energy 50 and drain
  50/s plus charge and unpack. Confirm supply and release.
* Deferred requires another target type, source layer, order, activation
  or range class. Check registered motion even with a Land sample.
  URA0401 and XEA0002 have air motion. Excluded marks death, suicide,
  dummy, teleport or no suitable emitter for this test only.
  The tap column is the available observation family even for blocked rows.

## Scheduling and scoring

launch.tsv adds 63 primary land candidates. Join T306 weapons.tsv for
minRadius, maxRadius, rateOfFire per second, damage, splash and target
masks. nominalTicks is nearest integer 10/rate and only schedules the
observation window. Rack charge/reload and muzzle gap/charge are in
seconds. Together, salvo sizes and projectiles are declared inputs.
A dash denotes an omitted value. Maintenance is the actor energy
requirement per second from T306 behaviors.tsv. Include URB1201 for
500 energy/s per station and check total load before grouping.
Use XEL0305 for unshielded tests, 7,200 HP and zero regeneration,
or the T325 UEL0303 shield control with 2,400 hull and 700 shield.
The latter has a different power budget and is outside this pilot.

Keep both initial commanders and all targets in hold state 1. Use
state 2 for attackers. Create targets only after bind and enablement
setup. Prefer target separation and ordinary acquisition. A separate
label-isolation experiment may disable a competing label with
SetWeaponEnabledByLabel and false before targets appear in both runs.
This affects aim and can drop a target. Record every request and any
later re-enable. Do not force-enable a conditional mount in the default
run. Count disabled, no acquisition, no emitted shot, missing selector,
different target and missing observation separately.

The flat field is 256 square, Y 16 through Z 143. Z 144 starts lower
terrain. At pilot positions nearest unintended enemy distance is
sqrt(1636), nearest enemy commander sqrt(1744), both above max 26.
The XEL0305 at (50,128) is inside its own 34 radius to power at
(24,124), so keep the target on hold. Verify target identity per call.
Use the full spacing check again if varying heading, offset or mount.

## Measured pilot

The T305 harness used the generated fire-1-a and fire-1-p scripts
with seed 9821. See fire-pair.tsv and each manifest for identities.
The ordinary and probe runs agree on all common markers and all
in-cap streams through completed state 200. Both readers returned
reference-clean. There was one known startup warning per leg.
The forced cap leaves replay tails and natural ending unscored.

fire-results.tsv reports eight live attackers. cadence.tsv records
observed per-tick groups. All 432 calls reached their intended target,
created a projectile, and matched muzzle XYZ to birth XYZ exactly.
All eight targets took damage and survived. URL0202 fires slots 7,6
in the same tick despite a declared projectiles value of one. UAL0106
fires 2,2,2 in a tick. The 432 calls have only 257 distinct projectile
IDs. First reuse occurs at script tick 126, serial 255. Join by trial
and serial, preserving entity IDs as values.

fire-1-p/events.tsv contains the exact ordered 17-digit observations.
Pose and birth carry world XYZ then WXYZ. Birth adds initial velocity,
zero on all 432 immediate returns. Point carries world XYZ and forward
XYZ at the named sample, before or after the call. Resolve slot order
from the declarations and refPath described above. All contributing
slots were present both before and after. Before and after measured
muzzle XYZ and forward agree. Local animated rotation, hidden controller
clocks and slot roll are unobserved in this probe. A position match
alone cannot establish them.
