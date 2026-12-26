# T68 · Isolated completions at the T64 offsets

## Question and scope

Can a single ordinary build beside the observed standing neighbors reproduce the
`OnAdjacentTo` nil-index warning in [T64 windows](../T64/windows.tsv) 1, 2, 4,
5 or 11? For storage, does either neighbor suffice at its observed offset, and
does the same arrangement warn on instant placement? A partial contact means
part of a side overlaps. The ordered structure must still reach completion.

T64 measured the type named by the warning and contacts around a completion.
It did not identify both callback arguments. The two UEB4202 actors in window
4 cannot be distinguished by a type-only warning. This is a controlled test
of sufficiency on sim-29, the [T65](../T65/README.md) version. T64 used another
match and revision. Do not infer the missing table key, original callback
arguments, necessity in the old match or a change to release criteria.

## Fixed scene and order

Use the four [T62 final1 inputs](../T62/survey.md) unchanged with a fresh
private scenario script. Use the checked T65 server, reader and Lua runtime,
isolated profiles, army 1, seed 9821, speed 10 and the same launch options.
Keep the commander and AI untouched. Use no other content or map. Separate
tool folders for concurrent lanes, with at most two lanes. A run consists
of one server followed by its own replay at focus −1. Preserve all trials
and partial results privately. Stop the affected operation on any application
control restriction.

Use one land site with intended finisher A at (48.5, 40.5) in X,Z, with
surface height 16 and zero rotation. At tick 5 create a UEL0309 at
(40.5, 40.5) and two remote, completed supply structures UEB1301 at
(128.5, 40.5) and UEB1302 at (160.5, 40.5). Keep these three in every case.
[T06](../T06/edges.tsv) records all four outputs for this builder. Confirm
eligibility again for each order. Use normal production and consumption
without changing resource balances directly. Create completed partners B
and C with CreateUnitHPR at ticks 6 and 7 respectively. At tick 10 call
IssueBuildMobile once for A after checking CanBuild and CanBuildStructureAt.
In the instant comparison create A at tick 10 instead. Do not issue other
orders. Verify the partners are complete before the order and at both sides
of the transition. T64 establishes standing neighbors at the transition.
Their earlier arrival times in this test are an experimental choice.

## Cases fixed before measurement

Offsets below are partner center minus A center in world units. A dash means
no partner. The primary observations come from [contacts](../T64/contacts.tsv).
Compare measured geometry using [the T64 dimensions](../T64/shapes.tsv).
Preserve gap, perpendicular span and containment as distinct measurements.

| Family and window | A | B | C | Primary observations |
| --- | --- | --- | --- | --- |
| storage 1 | ueb1106 | ueb1202 (−2, 0) | ueb4201 (−1, +2) | full span 2 on X, partial span 1 on Z |
| factory 2 | ueb0102 | ueb2104 (+2, +5) | — | gap 0.5 on Z, span 1 |
| shields 4 | ueb4202 | ueb4202 (+6, 0) | — | full span 6 on X |
| power 5 | ueb1201 | ueb4202 (+2, +6) | — | partial span 4 on Z |
| power 11 | ueb1201 | ueb4202 (+2, −6) | — | partial span 4 on Z |

* Run one ordinary order per distinct A with no partners. These four pilots
  check actual eligibility, placement, supply, timing and unattended AI activity.
* For each row run the ordinary arrangement twice in fresh directories,
  one matched gap order and one instant arrangement. For storage translate
  B and C together by (−2, +2), preserving the B to C separation. For the
  other rows move B two units farther along the indicated facing axis.
* For storage also order A beside B alone, C alone and C centered at (0, +2)
  alone. For power order A with B centered at (0, +6) and (0, −6) to check
  full overlap against the two partial contacts.
* Repeat any additional arrangement yielding a callback failure. Retain any
  differing outcomes. If the ordinary site check rejects a primary geometry,
  preserve that rejection. A separately labeled late-arrival trial may place
  the same partners after A is seen in progress and well before completion.
  Run a matching late gap in that event. Do not treat a rejected order as a
  warning-free completion. Document any further revision before running it.

Use a 3,000-beat upper bound for each uncalibrated order. For later trials of
a family use its no-partner pilot completion plus at least 100 ticks, rounded
up to a stop ending in 45 or 95 to leave room after the final scheduled
report. Use 95 for instant trials. Server and reader each have the T65
180-second safety timeout. Keep a missed bound as incomplete evidence.

## Observations and rejection criteria

Mark each action before and after it. Starting at 5, sample every tick through
completion plus 30 ticks, or until the bounded stop if incomplete. Remove
only the partners 20 ticks after completion, C then B, with Destroy. Sample
immediately before and after removal and through the recovery period. Keep
the logs through process exit. Separately bound any warning between the
last and next public marker, including initialization and shutdown.

Use the army's complete unit list including unfinished units. Retain handles
privately to identify B and C and distinguish A from an already present
same-type partner. Check the builder, supplies, commander and additions.
Reject missing or ambiguous A, substitution, failed eligibility, a different
site, actor loss, movement of a structure, wrong army, layer or dimensions,
or an extra actor interfering at the site. Preserve unrelated additions.
For ordered A require an unfinished interval followed by the same unit fully
built and no longer being built. For instant A require immediate completion.
Require a continuous trace, live partners at the intended offsets and
confirmed absence after removal. Reconstruct all edge distances from
measured positions, footprint and skirt including offsets. A point contact
is not a positive facing span.

Record public progress, health, layer, position and rates of the structures.
Compare the last incomplete sample, first complete sample, last sample before
removal, immediate and final samples. Separate energy and mass production and
consumption. Distinguish a measured operating effect from a script warning.
Count each adjacency callback failure by callback, named type when known,
nil-index signature, enclosing phase and tick interval. Retain other and
unattributed warnings separately, including shutdown. A failed attempt,
incomplete replay or unresolved warning attribution cannot support a negative.

## Independent checks and handoff

Follow [T62 reporting](../T62/reporting.md) and T65 pin and mount checks.
Check the pinned tools, input digests, generated script, approved content
manifest and exact launch arguments before accepting evidence. Require the
expected registry and termination, full live state prefix, every scheduled
50-beat report and each recorded report. Keep extra or missing reports,
reader state counts, shutdown rows and command counts visible. Compare the
entire ordered public marker sequences and callback outcomes between roles.
Validate the exported case inventory, role coverage, observations, matching
geometry, order and comparison logic offline. Use adversarial tests including
a failed placement, a spurious completion, wrong partner, partial-contact
misclassification, omitted warning and report mismatch.

Export only the lab recipe, project-owned scenario code, screened tables,
findings and offline checks. Keep paths, raw logs, recordings, native state,
diagnostics and the decision log private. A negative result applies only to
the measured setup and interval. State any differences in the established
timing, arrivals, production or other activity that limit attribution.
