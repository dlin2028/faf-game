# Commander target points

On T07 the two commanders select each other's Head with
AI.TargetBones. Reuse the V2 body and torso tracks. Bind
the measured UEL0001 Head on slot 4 relative to torso 1
and URL0001 Head on slot 5 relative to torso 2. Keep the
earlier weapon, beam, locomotion and rest frames unchanged.
Use all 77 or 21 samples respectively at the existing scale,
duration and clock. Never substitute an aiming direction or
world-space target value. Let native target selection and
aim respond to the generated attachment.

Check both branches against sim-74 and against each other.
URL0001 tracks UEL0001 slot 4 from script tick 3,275. Pitch
changes at 3,277 and a beam follows at 3,278. UEL0001 tracks
URL0001 slot 5 from 3,277 and fires at 3,279. Check the shot
at 3,299 for an effect persisting after retargeting. Verify
T03 separately. Preserve the ordinary short recordings and
all improved commander attacks.

## Moving aim points

The next shot selected a different point on the same opponent.
At script tick 3,338 the URL0001 primary weapon selected UEL0001
slot 5. The tracking weapon separately selected slot 3 at 3,340.
The beam first differs at beat 3,339. A cannon shot follows at
3,341. Both target lists are active on this approach.

Keep the selector order for UEL0001 (4, 6, 5, 1, 3, 2) and URL0001
(5, 2, 10, 6, 9, 13, 16). Reuse the torso, root and gun ancestors
already present. Bind the new local controls in the [UEF](../v2/actions/uel0001-targets.json) and
[Cybran](../v2/actions/url0001-targets.json) target tables.
The `slot` array identifies the ordered list of possible targets.
Each new input must lie on a route to one of those targets and
follow its parent, including a parent on a shared route. Reject
unresolved endpoints, repeated contributions and missing ancestors.
Keep URL0001 slot 9 unbound at rest. A foot plant can still adjust
the live rotation after playback. Keep it out of the walk values.

Preserve the last measured sample even where the next step returns
to the beginning. On URL0001 the last sample of slot 5 differs
from the first in X and Z. Repeating the first caused a live Z
difference at script tick 3,354. Slots 3, 12 and 16 also have
unequal endpoints. Keep older editions byte-for-byte reproducible.

## Anti-air weapons

At beat 3,356 of [T03](../reference/fixtures/T03/pins.tsv), an
aircraft and then a second aircraft fire TAARailgun01. Three
mobile anti-air vehicles each fire two rounds over the next three
beats. Their position, target point, readiness and launch times
agree. The first differing attachment is the weapon pivot.
The [static controls](../inventory/air-and-artillery.json)
specify slot, parent, selector, XYZ and WXYZ in unscaled model
space. Keep the full binary32 values and the given order.

| Model | Scale | Path and controller order |
| --- | ---: | --- |
| UEA0102 | .075 | Apply heading then negative pitch on 5 under root 0 |
| UEL0104 | .065 | Apply heading on 1 then negative pitch on 2 and launch at 6 then 7 |

Both are detail-zero model reads. Neither reads an action in
this window. Both aircraft exhausts (1, 2) and both trails (3, 4)
are active. Preserve the absent aircraft AttachPoint. On UEL0104
keep both exhausts on 3 and 4 and name the attached emitter's
anchor at 5 AttachPoint. The barrel at 2 is also a slider. Use
the resting translation for the opening pair. Let the engine
choose the aim and move the slider. Preserve the different
signed offsets of the two outlets.

Give the aircraft a short fuselage and paired swept wings with
a front pivot. Attach only the emitter housing to 5. Keep the
exhausts and trails free of weights. Keep the wheeled base for
the anti-air vehicle and fit a forked turret, with a separate
moving assembly at 2. Weight only the base, turntable and moving
assembly. No weapon logic or time-dependent values belong in
either model.

Check signed local values and live launch positions. Compare
the first observed position minus the first velocity with the
previous script sample. The 28 December review matched all 20
launches across the two providers in the T03 and T07 windows.
Two launches per provider were commander shots. The eight T03
launches per provider were from the paths above. Test each
static correction in isolation and compare both together.

## Field artillery

After the two commanders use the full target lists the earliest
T07 differences at 4,154 and 4,713 both involve UEA0102.
The next exchange at 4,861 also involves UEL0104 and UEL0103.
The artillery shell is still present at the 4,900 check.

For UEL0103 use the final eight rows in the same static table.
At .065 scale drive yaw on 1 and pitch and slide on 2.
Keep the recoil joint at 3 under 2. Slot 7 inherits both levels.
Keep the distinct pivot-to-recoil and
recoil-to-exit offsets, including the small Y component on 7.
Keep AttachPoint 4 and the right and left exhausts on 5 and 6.
Only the first four slots may carry weights. Use a separate
sleeve for the recoil carriage and a single moving tube. No
action file is required. Check the original launch through the
first split into five fragments. The simulation owns the timing
and creation of the fragments.

## Two static batteries

At beat 5,125 of T03 the first remaining unequal launch comes
from UEB2101. The 11 single shots from that battery and
four shots in pairs from UEB2104 account for 133 differing
entries through beat 5,175. Compare another approach with
these [two additional mounts](../inventory/uef-emplacements.json).
The same signed component order applies. Use .13 scale for both.

UEB2101 uses 0 → 1 → 2 → 3. Put the vertical outlet offset
above the barrel centerline. UEB2104 uses 0 → 1 → 3 → 4 or 5.
Keep both exit offsets and the slider on 3. The separate
Floatation control remains on 2 under 0 with its existing hide
behavior. Leave it out of the weapon path. Both use yaw on 1
and pitch on the barrel. Do not bind any mesh to a muzzle.
Use a low octagonal pedestal with raised sides and separate
barrel housings on these independent models. No action was read.
Test the paired volleys at beats 5,148 and 5,155 separately from
the initial single round.

## Paired heavy tank

The first remaining T03 difference at 6,386 is a pair of UEL0202
TDFGauss01 rounds. One round is removed at 6,393 on the trial
instead of 6,394. Existing effects diverge after that removal.
Both providers have the same target and heading and a different
pitch. Use the same unscaled static schema in the [heavy tank
table](../inventory/paired-tank.json). Apply scale .09. Keep
slot 0 and AttachPoint 5. Use yaw 1 and pitch 2. Preserve both
exhausts at 3 and 4 and the opposed X offsets on muzzles 6 and
7 under 2. No action was read. Put the armor over the barrel
hinge and support the paired tubes from the hinge. Weight only
the hull, turret and barrel. Compare both launch frames before
assessing the effect of the one-beat shift.

## Commander ground clearance

Preserve the new simulation targets, collision and all walks.
At detail zero keep the top of each UEL0001 sole in place and
raise the bottom on 13 by .017 and on 14 by .010 world units.
On URL0001 raise the ends of the two toe beams on slot 16 by
.023. Keep slot 13 unchanged. Test the independent geometry
against movement at 32 subdivisions per interval. Require
nonnegative clearance and one descending contact per foot on
each cycle. Preserve all lower details and earlier editions.

## Verification

Use the 28 December FAF 3840 [V2 conventions](../v2/README.md).
The targeting review covered 650 live rows, including 104 active
target reads. The local controls predict all 550 non-foot target
positions and 50 beam transforms. The other 100 positions include
foot planting. Neither foot was selected in this window. A look
at the selector list alone cannot establish which point was hit.

The [launch table](../v2/data/weapon-launches.tsv) records 40
shots. Read the tick as the launch script sample. The integer
muzzle is a zero-based model slot. Aim angles are radians. Other
numeric vectors use hexadecimal binary32 words in XYZ and WXYZ
order. The muzzle position and forward direction are measured.
The full world rotation is a model prediction. Subtract one beat
of travel from the first projectile position at binary32 precision.
Repeating the same tick and muzzle can denote different shooters.

Check the emitted local fields in both writers. Generate UEL0202
with its complete weapon chain while retaining its transport
selector. An earlier trial let the passenger definition mask the
new positions. It changed geometry without changing T03 at all.
Reject an unexpected parent, missing selector, changed resting
value or weight on any unused outlet. Compare the two native
recordings without observers. Keep state, scheduled checks,
registration order, game end and any later rows separate.
