# T605 · Mobile construction

Use [the paired harness](2026-12-29-differential-tests.md) on T113 flat,
an internal control only. Preserve the pinned FAF 3840 packages, reader,
writer, mount order, seed 9821, two human seats (factions 3 and 1),
sandbox and held commanders. Match, terrain, save and scenario identities
are shared by T113 trials 03 and 40. Only the test script changes. This
test measures neither Neroxis compatibility nor an army result.

## Selection

The specification reviewer screened the pinned 3840 construction,
builder arm, effects, preset and helper behavior and T06, T306, T416
and T598 observations. Use these three functional tables unchanged.
They contain no game source or assets.

* [Builders](../reference/fixtures/T605/builders.tsv) covers the 45
  distinct mobile Land T05 edges ending in b1101 in T306. Retain the
  registered preset. Order by group then lane. Schedule the 42 numbered
  entries. Earlier paired evidence covers UAL0301 and URL0105 on their
  generators and URL0301 assisting on URL0402. The last has no solo
  generator credit. Service stalls and T06 rates are prior observations.
* [Exclusions](../reference/fixtures/T605/excluded.tsv) accounts for ten
  more edges on seven Air helpers. Keep independent work unobserved.
* [Openings](../reference/fixtures/T605/openings.tsv) gives six actions
  and 23 ordered slot references. Join group and slot to
  [channels](../v2/attachments/channels.tsv), then refSha256 to sha256
  in the indicated V2 attachments table. For [T416](../reference/fixtures/T416/uel0309-168-active-values.tsv)
  join on refSha256. Expand comma-separated words and word*count runs.
  Repeat singletons across frames. For controls repeat the rest words.
  UEL0208 slots 13 and 14 inherit motion without direct keys. Preserve
  exact local XYZ and signed WXYZ from [controls](../v2/attachments/controls.tsv),
  multiplying XYZ by scaleBits once at binary32 precision. Use parent
  order and the [V2 relative transform and fractional clock rules](../v2/attachments/README.md).

Append XEL0209 on UEB3101 separately as group 11 lane 4 from T06 final1,
spawn (148,16,96), site (152,16,96), rate 17.5, range 5, scale 3d4ccccd,
route 0 to 6 to 8 to 14, yaw/pitch/aim 0/6/0, emitter 14. This radar
requires 80 work, 80 mass and 720 energy. The four generator types each
require 125 work, 75 mass and 750 energy.

## Controls

Resolve all three yaw, pitch and aim slots before attributing an arm.
Numeric zero is valid. Precedence is 5, yaw ±180°, pitch ±90°, both
at 360°/s. URL0105, URL0208 and URL0309 lack aim. Only XSL0208 and
XSL0309 add a second arm after the primary. Cybran helper spawning
uses root 0, the optimized helper's own muzzle is slot 1 under 0.
UEL0301_engineer has a pod anchor at 19 under 3 under 0. The pod has
its own root.

The non-looping opening starts held at zero with precedence 1.
Preparation uses +1 on the three Aeon engineers and +5 on the three
UEF engineers. With an arm, wait for opening before enabling and for
tracking to finish before disabling and reversing. Without an arm
reverse at -1 on stop. Determine direction from consecutive observed
seconds. An unchanged time can coexist with a nonzero rate. Neither
the cause of a hold nor arm enablement follows from a pose sample.

## Recipe and evidence

Generate ordinary then probe for each group. At script tick 5 create
URB1201 at (56,16,104), or in groups 5–11 create two URB1301 at
(48,16,96) then (48,16,116). Create builders in lane order with the
listed XYZ, army 1, Land, XYZW (0,0,0,1), fire state 1 for all.
At tick 10 test actor eligibility and army placement for each listed
site. When both succeed issue IssueBuildMobile with the sole actor,
site, product ID, empty options and false. Do not issue assistance.

Use the ordered integer site for both calls. At these even X and Z
orders the expected product center adds (0.5,0,0.5). The screened
group 1 run measured all three offsets. T308 works-finish-p measured
URB1101 at (124.5,16,128.5) for (124,16,128). T306 collision.tsv gives
all five products the same 1×1 footprint, 2×2 skirt and (-0.5,-0.5)
offsets. For each axis round the request minus 0.5 to nearest integer
with ties to even, then add 0.5. The radar center is a prediction.
Retain the actual center and report any mismatch. The final fraction
increase can coincide with focus clearing. Require prior attributed
growth for completion.

After inputs at every script tick 5 through 358 record support survival,
balances, actor entity, build rate, building state and focus. For each
lane count live products by its unique registered product ID, preserving
absence and ambiguity. Record product entity, army, actual XYZ,
fraction, being-built state, health and other units focused on the
product. Separate first sight, first positive work and completion.
Credit only growth after issue on consecutive samples of one same-army
entity at the assigned site, during attributed building focus. Track
other workers separately. Reject identity changes, lost products,
ambiguous sites, shared or unfocused work as proof of individual work.
Completion requires fraction one, no being-built flag and survival.
Keep failed eligibility, stalled work, absent samples and missing arms
distinct from verified progress. End marker at 359, cap 360.

In the probe also log body XYZ and WXYZ reordered from Lua XYZW,
BuildArmManipulator and BuildArm2Manipulator GetHeadingPitch readings
in radians, unit pause and BuildingOpenAnimManip seconds, duration,
fraction and displayed rate, then world XYZ and forward in slot order.
Use 17 significant digits. Separate missing handles from failed protected
reads. Preserve zero readings and report absent and failed reads
separately from the work result.
Never pass special selector -1 to a strict pose query. The three Aeon
engineers use local beam origins (0,0.40000000596046448,0) and
(0,0.25,0) on their generators, both identity WXYZ. Root 0 is a
distinct opening control. Keep Cybran helpers and UEL0301's pod separate.
Actual beam reads, intermediate stages, world slot roll and helper
contributions remain open. Sampling a route does not prove consumption.

Compare ordered markers, native states, views, entries, scheduled checks
and report presence on the corresponding untouched recordings. Keep
script ticks separate from completed states and tail differences.
Require common markers and live streams unchanged across arms on each
provider before crediting probes. Record the first unequal field,
entity, lane, input and previous sample. Reject missing, duplicated or
reordered samples. Test a changed slot, switched focus, replaced entity,
failed placement and unchanged fraction. Equal inert runs earn no work
credit. Use the existing plan, reference (reviewer only), run and compare
commands with fresh directories. Families mobilePilot, mobileRest and
mobileBuilders cover group 1, groups 2–11 and all groups respectively.

From the repository root, use a fresh destination for each plan.

```powershell
node tools/differential/main.mjs plan --family mobilePilot --out C:/lab/T605-pilot
node tools/differential/main.mjs plan --family mobileRest --out C:/lab/T605-rest
node --test tests/mobile-builders.test.mjs
```

Use the [standard runner](../../tools/differential/README.md) per
plan. In report.json, summary.mobileBuilders counts lanes across neutral
pairs. Each trial's events.mobileBuilders records both sides, including
the progress ticks, controller availability and focused growth count.
Matched progress covers the work observations only. Check scheduled
reports, ordered markers, probe-only differences and tails independently.
