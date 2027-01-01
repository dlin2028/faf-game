# T716 · Long-range direct fire and the sniper switch

Exercise the [T684 weapon gaps](../reference/fixtures/T684/operations.tsv)
for the three buildable direct-fire candidates DAL0310, XEB2306 and
XSL0305. Each has an automatic projectile attack from Land.
Keep the [earlier controls](2026-12-28-active-mounts.md) and
[T242 parameter observations](../reference/fixtures/T242/controllers.tsv).
Their firing conditions differ from the following case.

Use seed 716, match seed 9821, flat Actor Lab and held commanders.
At script tick 5 place the held URB1201 at (24,16,124), a held
friendly UEL0105 spotter at (104,16,84) and the held shooter at
(64,16,96) facing east. At 30 place the held enemy UEB1301 at
(104,16,96) with identity orientation. The spotter is clear of
the line of fire. Forty map units is beyond each shooter's vision
and within direct range. At 36 release hold and issue a unit
attack. All units start on Land.

## Branches

In each branch write the ordinary case before the probe. For
XSL0305 keep the normal setting, set RULEUTC_WeaponToggle at
tick 6 for the sniper setting, or switch from normal at tick 60.
Observe the actual bit every script tick from 5 through 358 after
any request. The late switch tests a change between shots. At
31, 35, 42, 60, 76, 100, 125, 150, 200, 250, 300 and 358 check
the target's health and survival. Mark the end at 359 and cap at
360. Apply the same schedule without a toggle to the other two
shooters. Do not force weapon readiness or an animation phase.

| Shooter | Expected firing path | Control to distinguish |
| --- | --- | --- |
| XSL0305 | MainGun 2, 0/1/3 | SDFSniperShot01 versus SDFSniperShot02 |
| DAL0310 | MainGun 1, 0/1/2/4 | ADFShieldDisruptor01 |
| XEB2306 | MainGun 1, 0/1/2/5 | TDFHeavyPlasmaGatlingCannon01 |

A specification review of FAF 3840 reports 38 and 152 ticks
between sustained shots for XSL0305. The sniper setting adds five
charge ticks. Both use slot 1 for aiming and recoil and slot 3 for
the muzzle. Weapon 3 contributes parameters. Verify the actual
weapon and projectile on every call. Measure the late switch and
its reload timing independently. DAL0310 charges for five ticks,
aims through 1 and 2 and fires nominally every 20 ticks. A shot at
an unshielded target cannot establish shield suppression. XEB2306
automatically unpacks and charges for two seconds. Check multiple
15-round bursts with the power source in place. Observe spinning
slot 3, the aim point at 6 beneath it, exhaust at 4 beneath 2 and
the separate exit at 5. A rotation on slot 3 must not move slot 5
through inheritance.

## Verify

On the probe bind all runtime mounts by index. At creation retain
the serial, selector, actual target and aim coordinates, source
and target XYZ and WXYZ, chain XYZ and forward, muzzle, immediate
birth XYZ, WXYZ and velocity, and the returned projectile blueprint
identifier. Convert Lua XYZW to WXYZ. Keep exact available rest and
animated contributions by slot and time. A file load does not show
the active phase, and multiple coincident coordinates cannot
identify a single internally selected slot.

Require original writer and reference playback agreement. Read
the recordings on installed sim-131 with matching settings.
Compare states, views, ordered entries, markers, checks and
outcomes through the cap, plus ordinary versus probe behavior
on both sides. Report the strict tails separately. Reject stale
switch times, a shifted spotter or target, missing bindings,
wrong ammunition, a missing launch and altered birth vectors.
Use normal versus sniper as the first control. Isolate any
ordinary mismatch before expanding to the other schedules.
