# T278–T287 · Waterline, release and aim in sim-89

Use the [T246 profiles and recordings](../T246/method.md),
[T262 diagnostic procedure](../T262/method.md) and the signed
[sim-89 recipe](../../../changes/2026-12-29-waterline-controls.md).
The reference team used read-only inputs. The data below contain
screened simulation measurements only. All diagnostic patches
and shortened recordings are separate from ordinary results.

## Waterline coverage

Join [all 675 IDs](coverage.tsv) to the V2.2 provider and scale.
The [model comparison](models.tsv) covers 176 eligible IDs,
174 distinct resolved model and scale pairs and 2,562 numeric
slots. T246 reads cover 122 of the 174 pairs. Other routes are
[conditional](conditional.tsv) or excluded. Loaded models alone
do not establish a death, active controller or random selection.

Start from sim-87 with the [berth6 overlay](overlay.tsv).
There are 430 differing paths on 73 loaded pairs. The additional
XSL0201 change in sim-88 leaves 427 on 72 pairs. A change to
a shared parent can correct several paths. Test each signed local
frame and the composed path separately.

Check the layer before destruction. Air crash, transport release,
hover, submarine and naval transition cases can reach the water
through different routes. For ballistic land passengers account
for a water impact before the kill. Distinguish seabed movement
and direct destruction. Check the two XRB structure overrides.
For URS0201 use the water sequence 272 then 271. Keep dry and
superseded entries separate. See [death order and draw intervals](death.tsv),
[loaded action coverage](actions.tsv), the [seven additional
groups](batch.tsv), their [channels](inputs.tsv) and [selectors](selectors.tsv).
[Other controls](other.tsv) still need evidence of simultaneous
use. T285 adds [78 pins](../../../v2/attachments/mixed-89.tsv)
for mixed actions. Six previously unresolved checks now consist
of three exact bindings and three absences on both sides.

Resolve selection and random draws in the engine. The point's
last published Y determines the branch before jitter. At depth
below 1 include surface effects. Negative depth chooses a hit.
Otherwise the lifetime draw uses integers 50 through 200.
Only depth above 1 adds the deeper effects. A change in the
aggregate random cursor alone cannot identify a specific draw.

## First differing states

Keep XYZ and WXYZ as hexadecimal binary32 words, including signed
zeros. Convert Lua XYZW at the observer. Apply a relative key to
unscaled inverse rest, scale translation once, then compose into
the current local frame. Resolve parent before child. Distinguish
observed XYZ and forward from calculated world WXYZ. Compare
through the last recorded advance before any truncated tail.

* **A14 at 10,247.** The [clock samples](../T279/clocks.tsv)
  and [stages](../T279/stages.tsv) use the script observation,
  before the next completed state. UAS0102 plays death 03 at
  3.599998712539673 seconds. UAS0203 plays death 01 at 4.75.
  Keep the [masks](../T279/mask.tsv) and the unactioned slot 5
  on UAS0203. The pitch at UAS0102 slot 2 is inferred from 42
  recorded forward vectors. The [water read](../T279/waterline.tsv)
  changes from 17.73643684387207 to 17.455450057983398 at a
  surface of 17.5. The lifetime is 54. Four entries differed
  among 2,496. T279 compares both observations and their receipts.
* **A51 at 10,322.** [Fold then walk](../T281/stages.tsv)
  reproduces all 125 readings across the five slots and all
  [six releases](../T281/url0107-release.tsv). The held fold
  clock is zero with rate −1. At release ordinal 365 use the
  walk phase from [the same observation](../T281/clocks.tsv).
  [Reversing the order](../T281/url0107-test.tsv) misses 18
  of 25 root readings. Omitting slot 10 misses a release.
  Omitting slot 5 alone leaves these samples unchanged. Three
  states differed without a failed check.
* **A45 at 11,686.** Only four entries differ. Both pods and
  both companions retain positions and change current orientation.
  [The saved builder](../T280/builder.tsv) has stopped walking.
  Compute the residual with one quarter of the slew limit,
  then compare the [two poses](../T280/stages.tsv). The earlier
  walk clock is unknown. An isolated change of [231 signed
  keys](../T280/inputs.tsv) matches the [entire available
  window](../T280/proof.tsv). There is no game end.
* **A11 at 16,376.** The third [waterline choice](../T282/waterline.tsv)
  uses the [previous pose](../T282/stages.tsv) at XSA0202 slot
  5. It is submerged at 17.25576400756836. The jitter and scale
  agree. The branch and following delay differ. The actual
  lifetime value is unknown.
* **A29 at 22,205.** Of 4,630 entries only [one projectile](../T284/entries.tsv)
  differs. Its [saved target](../T284/shots.tsv) is UEB4202 at
  ordinal zero. [Compare the full pose](../T284/stages.tsv) of
  Spinner 2 under root 0. URL0107 aims from slot 12 and launches
  from previous slot 13. Do not transfer the A51 fold clock.
  The combined pilot before this correction disagreed on 47
  states despite all 550 checks and the same game end. With
  the target correction all 27,470 states agree. That pilot's
  final package check detected a concurrent renderer cache.
  Only use the separate verified installation for acceptance.

## Other targets

T287 uses sim-88 with the 82 changes preceding the A29 target
correction. Compare the [ordered target lookups](../T287/coverage.tsv)
by resolved model and scale, slot, ancestor and signed rest.
Of 291 ordinals across 78 paths, 281 agree, six differ and
four are [preserved misses](../T287/absence.tsv). Two differences
affect root rotation alone. The [remaining candidates](../T287/priority.tsv)
include UEB4301, UAB3202 and URB3202. Keep [dependent
rotators](../T287/dependent.tsv) separate.

Of 347 loaded channel comparisons, 344 match or have no binding
on either side. The [three leads](../T287/motion.tsv) concern
UEB4202's upgrade and UEL0208's wheel action. The upgrade has
91 repeated rest keys on two channels. Relative evaluation can
still leave a small difference on the root. The wheel root
differs at nine keys by one binary32 step on Y. The attachment
point still matches in model space at 51 keys and 150 quarter
intervals. These are exposure checks. The A29 shot is the only
new demonstrated target failure here.
