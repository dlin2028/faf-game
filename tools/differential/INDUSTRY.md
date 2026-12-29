# T376 · Production, upgrades and interruptions

## Reproduce the batches

Use the [T305 procedure](README.md) with separate matching review
and candidate work directories for each family.

```powershell
$tool = 'tools/differential/main.mjs'
node tools/differential/industry-plan.mjs > C:/lab/industry-selection.json
node $tool plan --family industryPilot --out C:/lab/industry-pilot
node $tool plan --family industryRest --out C:/lab/industry-rest
node --test tests/differential-industry.test.mjs
```

The [three pilot pairs](../../spec/reference/fixtures/T376/pilot.md)
are flat-1, beach-1 and held. The remaining 14 pairs use the same
recipe. Alternatively use `--family industry` for all 17 pairs in
one directory. The fixed plan uses the [screened decisions](../../spec/reference/fixtures/T376/screen.tsv).
Recompute that table on a coverage directory with
`node tools/differential/industry-plan.mjs SCREEN`. Keep later
rankings distinct from this campaign.

Read `trials[].events.industry.sites[]` for each activation, including
source and product, orders, linked product IDs, first work, completion,
interruption and site-specific differences. The two histories are
scoped to the common markers. In particular `result=complete` can
coexist with an unsuccessful pause, a differing probe or a live
failure. A malformed candidate stream retains its ordered differences
and carries an `invalid` diagnostic. Use [T378](INDUSTRY-ISOLATION.md)
to isolate a source.

## Selection

Use the 675-ID combined357-92 screen. Keep the original 85 factory and
69 upgrade decisions separate. For each, retain the observed operation
state, distinct structural causes on building and rolloff routes, total
structural groups and relevant action groups. Include only factory
build, open and platform actions and upgrade, pump, open and activation
actions for upgrades. A path witness requires a nonempty pathRead other
than `-`. A group hit alone cannot confirm a file read.

Join T306 capabilities, build-options and eco measurements. For this first
window choose untested stationary base structures with a positive build
rate and T05 edges. Defer support factories requiring HQ context,
experimental production and the four sensor upgrades in T362 and T372.
Restrict this window to Land and Water sources. Pick the shortest mobile
product in the matching factory domain with estimated duration 50 to
1,600 ticks. A gate produces its base support commander. For upgrades
use the declared upgrade target, estimated duration at most 1,600 ticks.
Use BuildTime multiplied by 10 divided by source BuildRate for planning
only. Retain reasons for unmet conditions.

Rank the two operations separately by presence of a changed build route,
positive file read with a channel gap, structural groups, action gaps
and read actions, then by ID. Fill 12 flat and four beach batches.
Take the next two disjoint upgrades then two disjoint factory edges,
skipping any duplicate ID within a batch. Do not reuse an operation on
a source across batches. Add a seventeenth control repeating the first
flat batch and leaving the last upgrade paused. These choices bound the
initial experiment only.

## Commands and observations

Use the T305 pair, seed 9821 and the existing Actor Lab fields.
Spawn army 1 sources in increasing X at 52, 100, 148 and 196, at tick 5,
identity XYZW and hold fire. Use Y 16 Z 104 on flat, Y 12 Z 192 on
beach. Use the T362 resource grants. Observe before issuing orders.

* At 12 request one normal factory product at each of the first two
  sites and a normal upgrade at the last two. Record CanBuild and the
  actual entity before each order. Keep a skipped order separate.
* Leave the first production uninterrupted. At 30 pause sites two to
  four. At 45 unpause sites two and three. At site four clear the
  queue, stop, unpause in order at 45 and issue the upgrade again at
  76. In the held control omit both changes to site four.
* Set the cap to 200 ticks beyond the longest estimate, rounded up
  to a multiple of 50. End at cap minus one. Record the live source
  and target census every tick, including entity, blueprint, fraction,
  construction and pause flags, focus and parent. Keep complete and
  missing product histories distinct. No direct setters for progress.
* In the probe, sample economy and work state, body XYZ WXYZ, guarded
  upgrade clock and all numeric slots in ascending order, including
  parents, at tick 5, every tick 11–90, every tenth tick, at a change
  in membership, building or parent, and at the final census. Use
  world XYZ and positive-Z directions. A direction does not identify
  a full rotation. Keep unavailable clocks distinct from absence.
  Further exact controller measurements require a screened handoff.

## Scoring

Validate spawn positions, input order, grants, tick continuity, marker
arity and all scheduled probe reads. Reject malformed reference rows.
Compare the candidate by ordered field, first unequal tick, entity and
site inputs. Check every state, view, entry and scheduled report and
require ordinary/probe neutrality on each side. Keep tails separate.

A completed route requires a partial product linked to its source,
increasing fraction, and a surviving complete product at the end.
A factory must survive and release it. An upgrade must replace its
source. A pause requires a held partial fraction and paused source
before resume. A retry requires the old product gone, empty focus and
a distinct new product after reissue. Verify the held control stays
partial until the last census. Report missing, skipped and unfinished
work separately. Give no completion credit for an issued command,
an unavailable operation or the held control. Test malformed streams,
broken links, missing stages, altered held fractions, order timing
and a changed slot sample with synthetic markers.
