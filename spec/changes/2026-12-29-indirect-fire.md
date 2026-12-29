# T418 · Automatic indirect fire at measured distances

The [T338 screen](../reference/fixtures/T338/actors.tsv) defers 24
registrations with the single reason `indirect`. Use all 24 without
changing that screen. In the installed sim-96 comparison through
T408, UEL0304 already has a matched weapon exercise. Keep it as a
control. Test all 23 remaining actors independently, including each
faction's mobile artillery, stationary guns and tactical missiles.
Validate every active mount against the [T306 ranges](../reference/fixtures/T306/weapons.tsv)
and [V2 selectors](../v2/weapons/pairs.tsv).

## Inputs and scheduling

Use [the automatic fire procedure](2026-12-29-stationary-fire.md)
and flat Actor Lab, same engine, packages, player slots, command
stream, match seed 9821 and game options. Each pair has one attacker
and one held XEL0305 at XZ (44,100). At tick 5 after the usual
power station create one held UEL0101 at (44,82) for visibility,
then held URB1301 at (68,46), (88,46) and (108,46) for supply.
Use army 1 and identity orientation for all support. Create the
attacker next on fire state 2. Keep both commanders on hold.
Require both the attacker's minimum and maximum radii to bracket
the victim distance. The opposing commander at (224,32) must be
outside all automatic range intervals, including when closer than
minimum range. Reject manual mounts and unresolved muzzle paths.

Choose the attacker's X offset from the victim as 166 for a minimum
of 150, 64 for 50, 41 for 25, 27 for maxima above 30 otherwise,
and 18 for the short artillery. In T338 roster order draw three
unsigned words per actor from the generator `1664525 x + 1013904223`
modulo 2^32 starting at 418. Use the first modulo 9 minus 4 for
the signed Z offset, the second modulo 31 minus 105 for heading
in degrees, and the third modulo 6 plus 21 for the victim's spawn
tick. Keep angles and Y as in T338. Hold positions and issue no
manual attack. Use a 600-beat horizon with health observations
one beat after target arrival and at 50, 100, 200, 300, 450 and
598. Test UEL0304, UAL0103, URL0111 and UAB2302 first. A repeated
draw must leave each actor's inputs independent of batch splits.

## Evidence and limits

Keep the existing paired marker order, adding the four support
spawns in both jobs. Inspect runtime mount count and each actual
call before and after projectile creation. Record target, exact
selector type and value, sampled chain positions and forward axes,
body and birth XYZ and WXYZ, initial velocity and subsequent damage.
Keep every ordered state, calculated check, stored report and view
entry through the cap in scope. Check that observation itself did
not change either provider's behavior. Preserve tails, missing
reports and timing or content differences separately.

Report attempted and positively firing actors separately. Distinguish
actual target acquisition from general weapon activity, and a live
birth from a call without a returned projectile. Require actual
damage to claim a health effect. Keep silent guns and alternative
targets visible. A model read, an in-range spawn or absence of a
desync cannot establish a launch. No ordinary lobby or natural
ending claim follows from these tests.

## UEB2401 · Recover the moving barrel during opening

The original-input and installed sim-96 arms both read group 141
AOpen. At tick 50, actor 6 first differs at slot 4. The original
X coordinate is 206.06588745117188 and sim-96 gives 206.08692932128906.
The direction agrees. Six point rows differ along the route through
4, 5 and 10. The original-input launches at ticks 262 and 342 have
matching targets and births in the baseline.

Preserve the model, origin, yaw and first barrel. Use the
[three measured bindings](../reference/fixtures/T418/ueb2401-141-active-inputs.tsv)
and [signed component sequences](../reference/fixtures/T418/ueb2401-141-active-values.tsv)
in slot order with the ordinary action decoder. Validate the model
scale `3da3d70a`, action duration `406aaaab`, 111 frames, selectors,
parent, unscaled rest XYZ and WXYZ and expanded channel digests.
Keep 0, 1, 2 and all off-route slots unchanged. First fit the
extension at nominal key 42. Distinguish a fit from measured timing.
Retest the original trial pair and all of A. Preserve both launches,
health, live checks and other markers. Do not change acquisition,
aim, recoil or projectile creation.

The [clock samples](../reference/fixtures/T418/ueb2401-141-clocks.tsv)
show all 11 slots enabled, rate one and saved time 1.5000002384
at frame 50. The saved phase is 45.00000762939453. The previous
phase fits 42.00000762939453, with all six previous points agreeing
at script tick 50 after applying the correction. Hold frame 110
on the six later completed samples. Preserve yaw on 1, pitch on
2 and the two slider offsets on 4 and 5 at 300 and 350. Compare
the [local and world stages](../reference/fixtures/T418/ueb2401-141-stages.tsv)
for both skins, using sampled aim rotations. Keep calculations
separate from the 24 points on each provider measured by the
script. Validate [both launches](../reference/fixtures/T418/ueb2401-141-births.tsv)
and the [focused comparison](../reference/fixtures/T418/ueb2401-141-focus.tsv)
against the [table digests](../reference/fixtures/T418/ueb2401-141-pins.tsv).
