# T338 · Automatic fire at stationary land targets

This extends the T305 paired differential suite after T334. Use only
screened inputs from T306 and V2 and the independent T312 controls.
Run the same pinned scfa-re provider, field, fixed match seed 9821,
settings and commands in both arms. A test varies only its scenario
inputs and whether it observes the actual firing calls.

## Pilot

Start on the T305 flat field. At script tick 5 supply army 1 with one
URB1201 at (24,16,124), hold fire, then place the following attackers
on army 1 in order, all facing positive Z. Coordinates use game units.
Z is 72 for the first row and 120 for the second. In each row X is
44, 100, 156 and 212. Keep both commanders on hold. Set attackers to
fire state 2. Use UEL0106, URL0107, UAL0106, UEL0202 in the first row
and XSL0202, UEL0303, URL0202, XSB2101 in the second. At tick 20 put
one independent enemy XEL0305 on hold at relative X +6 and Z +8
for each actor, in the same order. All units start at Y 16. Do not
force a target choice, aim or projectile. This measures normal
automatic acquisition within radius 10 to each intended target.
Enemy targets are durable enough to observe several firing cycles.
Check isolation using actual target identity when available.
Keep terrain Z below 144, where the surface drops from 16 to 4.
End at script tick 199 and compare through completed state 200.

In both versions log placement, entity identity, exact pose inputs,
target health and whether each target is dead or absent at ticks
21, 50, 100, 150 and 198. A disappearance is distinct from zero
health on a retained body. Preserve skipped or unscored observations.
Require identical ordinary events, tick states, computed checks, views
and ordered entries through the cap between members of each pair.
Report recording authority, tails and native report gaps separately.

## Observation

In the probe install wrappers before targets appear. Bind weapon
indices once per instance and preserve argument order, return values
and side effects. Observe each applicable projectile creation method
without invoking it twice. Log simulation tick, owner, weapon index,
invocation sequence, actual selector including case and numeric type,
target if available, and direct muzzle XYZ. Resolve the active model
and confirm selector availability before taking any diagnostic read.
Log root and contributing local route slots in parent order as actual
world XYZ and forward vectors. Keep probe reads distinct from direct
game calls. Log body XYZ, WXYZ, projectile identity, initial XYZ,
WXYZ and velocity immediately on return or an explicit no-shot.
Lua returns XYZW. Retain 17 significant digits on numeric fields.
Capture before and after the first launch, holds and subsequent
shots as available. Keep ambiguous and missing routes visible.
Stop sampling at the cap. Do not allow a probe to change gameplay.

Count actual calls, births, targets and damage independently. Preserve
repeated declarations such as the three Turret occurrences on UAL0106.
Alternate racks may share a selector. A single invocation does not
establish a complete salvo. A change of shot owner, order, selector,
target, timing or any component must identify the earliest unequal
field. Never promote an unobserved weapon or alias to a behavioral
match. Reject duplicate actors, invalid coordinates or field, unknown
IDs, invalid routes, broken spawn or shot order, impossible marker
counts and nonfinite samples. Preserve unexplained game behavior as
a failure or open case.

## Variations and verification

Use the screened roster by actor, mount and first unequal ancestor.
Keep one applicability decision per registered ID and per listed mount.
For each batch retain rejected and deferred reasons. Select eligible
direct projectile weapons first, with a passing control where possible.
Keep weapon-less actors, beams, hidden, conditional and special attacks
separate. A deterministic selection seed controls order, delay, heading
and reachable target offsets. It does not change the in-game seed.
Record the concrete plan and verify screen hashes. Use bounded groups
and explicitly check for another target within acquisition radius.
Treat a changed launch as evidence only for the owner, mount and
selector read in that case. Before promoting a correction, rerun the
ordinary case and longer regressions. Check sensitivity to a deliberate
disposable displacement at an observed muzzle. Preserve surviving
mutations and untested paths.

## Seeded firing groups

Use the T338 actor and weapon screen in roster order. Plan one case
pair for each chosen group on installed provider inputs. Retain
every eligibility reason across 675 actors and all 642 declarations.
Keep the pilot as a regression. In this first extension include
single, pilot, paired and isolated direct projectiles when a model
and a muzzle path are available. Record each deferral. Beam creation
has a separate observation method and remains outside this sequence.
A declaration does not establish that a mount actually activates.

Classify a candidate by the earliest differing ancestor on any ordered
muzzle path at the actor's measured model and scale. Record the
relevant action differences on those paths. Prioritize actors with
structural gaps, followed by motion candidates and matched controls.
Do not treat unobserved commands as covered. For an isolated actor
use its own case. For any two coactive weapons on a paired actor,
keep the same unit and observe both. Keep large actors or long ranges
out of the close formation. Overlap tests may ignore manually fired
mounts only because this scenario never issues a manual-fire order.
Observe every mount in the probe, including an unexpected manual shot.

Use the T334 unsigned generator with a nonzero 32-bit seed. Preserve
the exact chosen actor order and membership when taking a window.
For short-range actors choose up to eight cells at the pilot locations
with all other targets outside automatic reach. For a single actor
use X 92, Z 88. Choose a signed target offset of (6,8) or (8,6)
in the X,Z plane. Keep Y 16 and both X and Z positive, Z below 144.
Select from headings 0, 45, 90, 180, 270 or 315 degrees from positive
Z towards X. Choose target arrival between 15 and 29 ticks inclusive.
Preserve 9821 as the engine seed. Reject missing or impossible routes,
crossfire, overlapping cells, invalid timing, unknown selectors or
duplicate jobs before use. Log actual shots even when they miss, hit
another target or use a selector absent from the declarations.
Re-run a differing actor as an isolated pair with the same heading,
relative target and arrival time. Retain the full failing case if
the isolated case no longer reproduces it.

## T342 runtime mounts and numeric representation

XRL0403 has seven declared entries but six runtime weapons at
script tick 5. The first probe stopped on index 7. Keep the failed
attempt separate. Do not treat declaration count as an index bound.
Before hooking a seeded actor measure its active count, preserve
order and only query valid runtime indices. Record any absent
declaration separately. A death-only weapon may not exist in the
runtime list. A missing mount cannot receive firing credit. Keep
the exact original T338 pilot bytes and its separate result.

Arrival angle is expressed in degrees. The runtime receives
binary32 values for orientation. At heading 315 the observed
W is -0.92387950420379639. Compare input components at their
measured representation, preserving sign. Continue to compare
reference and candidate events exactly. Keep even a one-bit
difference on an observed launch. Serial number within the job
identifies an invocation. A projectile entity ID can be reused,
as at pilot tick 126 on serial 255.

## T344 · Disposable launch controls

Use the T338 pilot ordinary and probe cases and a clean installed
control. On the generated UEL0106 model only, translate local Y of
the right muzzle at numeric slot 17 by +0.125 in unscaled model
units, rounded once to binary32. Keep the inverse bind, the left
muzzle at 18, all other slots, scripts, installations and replays
unchanged. The second case reverses the selection and changes only
the left muzzle. Validate the exact slot labels, installed hash
and every copied output. Use fresh disposable overlays and require
an actual model read. A changed hash outside a read path does not
count as detection. Reject any other actor or slot for this control,
preserving the UAL0301 tests.

Score every stream and marker in both versions against the control.
Report the first unequal operation, field and tick, plus actual
calls and differing births separately for each muzzle including
the untouched one. Do not assume a later launch still matches after
a changed impact or targeting decision. Count a surviving mutation,
missing read or failing control separately. Repeat one detected case
with that actor alone in the central cell. Require a matching clean
pair and the same changed first muzzle in the same earliest shot
of that actor before calling the reduction successful.
