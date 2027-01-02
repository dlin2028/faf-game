# T803 · Sight at rest across five further land groups

## Selection

Continue the [T802 structure trials](2027-01-02-structure-vision.md).
Keep T655 and T802 scripts, evidence, labels and results intact. Use
[T306 capabilities](../reference/fixtures/T306/capabilities.tsv)
and [declared radii](../reference/fixtures/T306/behaviors.tsv).
Require base, Land and exactly VisionRadius,WaterVisionRadius.
All 152 added observations were untested in T787. No ID belongs to
two groups. Use stable ascending ID order in each group. Pin the
complete ordered ID and radius list for each group, and reject a
missing, repeated or changed declaration. For each group compute SHA-256
over one UTF-8 line per actor with ID, tab, decimal integer radius and LF.
Select the five short-radius factories by DRLK005 and XRL0002 to XRL0005
and check the measured radius on each.

The four structure groups have RULEUMT_None and category STRUCTURE.
The moving group uses the stated movement types and starts at rest.
The unit type alone establishes no measurement.

| Group | Additional selection | Counts by radius | Target offsets | Cap |
| --- | --- | --- | --- | ---: |
| factories | Factory flag one, radius above 4 | 1 at 10, 44 at 20 | 8, 12, 22 | 1650 |
| deployment | Factory flag one, radius 4 | 5 at 4 | 2, 6, 12 | 250 |
| power | Weapon kinds exactly Death | 12 at 10, 1 at 14, 12 at 20 | 8, 12, 22 | 950 |
| defenses | At least one weapon, kinds other than Death alone | 8 at 20, 17 at 24, 23 at 28 | 12, 22, 32 | 1750 |
| shore | RULEUMT_Hover, RULEUMT_Amphibious or RULEUMT_AmphibiousFloating | 7 at 18, 11 at 20, 2 at 22, 6 at 26, 1 at 32, 2 at 50 | 12, 22, 54 | 1100 |

## Inputs

Generate `landSight` in table order with identifiers
`vision-803-<group>-a` and `vision-803-<group>-p`. Allow generating
each group as its own pair using the family name and capitalized group
name, for example `landSightFactories`. Reject an unknown group, mismatched
probe, field or cap. Keep the generated Syrtis terrain, its manifest,
held commanders, two armies and seed 9821. Place all targets on Z
342. X is 328 plus each offset. Use initial Y 36.9453125 for offsets
2, 6, 12, 22 and 32, 36.9375 for 8, and 36.8515625 for 54. These
values come from the [pinned diagnostic terrain](2027-01-01-storm-replacement.md)
at the integer grid points. Check the original generated file's hash
and dimensions, then decode each little-endian unsigned 16-bit
height sample in row order with stride 1,025 at scale 1/128. Use
actual poses for comparison even if actors subsequently settle.
The larger structures use a near distance of 8 to clear their skirts.

Retain T802's creation tick 20 + 36i, removal 18 ticks later,
targets, control settings and exact event order. Stop sampling after
cap minus two. Mark the end at cap minus one. Allow one or more
ticks for clearance after every 36-tick interval including the last.
Preserve non-observation when contacts, land layer or visibility
do not meet the measurement requirements. Neither a missing target
nor a failed launch proves absence of sight.

## Verification and reporting

Use synchronous logging. Compare an ordinary recording and probe
from each group against their private readers and the installed
sim-132. Enforce the T802 marker and timing checks independently
for every observer. Check each target's presence, current direct
sight and radar at every tick, including clearance and the period
before the first actor. Use the actual acquisition and loss
intervals. If contact changes more than twice, retain every
transition and never fill the gap by interpolation. Require the
T802 qualification conditions, paired recording identity, neutral
probing and all scheduled reports for credit. Keep strict and
live verdicts separate. These runs cover stationary land sight
only, including for units capable of moving or changing layers.

For positive controls retain the T655 reduced-radius diagnostic and
all measured T802 intervals. Test negative cases with swapped groups,
an unregistered ID, a wrong cap, missing contact and a change to
the most distant target. Compare every stored and computed report,
state, view, ordered entry, event and outcome. Preserve failed
attempts and missing reports independently from any complete repeats.
Keep T787 and T802 individually reproducible when updating the
current operation report. Preserve the original default command for
T787. Use `--through T802` to reproduce the T802 totals and
`--current` for the latest verified cohort. For `--through` include
only registered additions up to and including the named milestone.
Reject unknown, absent, extra or conflicting selections.

## Absent participants

In these five groups check both arms for failed creation or disposal
before using an actor, including the tick of its scheduled removal.
Check each target before its first use and again before sampling each
tick. Never query a discarded body. If an observer is unavailable,
mark `gone|observer|ID` with its lowercase blueprint ID. For a missing
target mark `gone|target|index` with its one-based index. End the
scenario thread without the success marker. Preserve the observed
prefix, tick and identity but reject the arm and its pair for credit.
Do not interpret a missing body as a successful loss of sight. This
does not change the earlier T655 or T802 scripts.
