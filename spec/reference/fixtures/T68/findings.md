# T68 · Completion changed resource rates without reproducing the warning

None of the 29 isolated cases logged `OnAdjacentTo` or `OnNotAdjacentTo`
on either the server or the reader, including shutdown. The five T64
arrangements each finished twice through an ordinary build at the specified
center. The tested offsets and completion order alone did not reproduce the
warning on sim-29.

## What changed at completion

The [actor records](actors.tsv) and [measured contacts](contacts.tsv) match
the [T64 placements](../T64/contacts.tsv). Each ordinary order passed the
builder and site checks at tick 10. The building appeared at tick 19 and
first advanced at 21. Each partner stood in place before the order and
through completion. No build snapped to a different center.

| T64 window | Finisher and standing partner | Last incomplete tick to first complete tick | Effect in both ordinary runs |
| --- | --- | --- | --- |
| 1 | UEB1106 beside UEB1202 and UEB4201 | 96 to 97 | UEB1202 mass production rose from 6 to 6.75 per second. |
| 2 | UEB0102 beside UEB2104 | 112 to 113 | Neither structure reported a rate change at completion across the 0.5 gap. |
| 4 | UEB4202 beside UEB4202 | 373 to 374 | Both reported energy demand of 200 throughout their joint occupancy. |
| 5 and 11 | UEB1201 beside UEB4202 at (+2, +6) and (+2, −6) | 696 to 697 | The shield continued to draw 200 on both partial edges. |

**Storage.** The extractor showed the same increase with the UEB4201 omitted.
The increase also appeared on immediate storage placement at tick 10. Moving
both partners away together preserved their relative positions and left
extractor production at 6. The partial and centered UEB4201-only controls
each stayed at zero on the measured rates. The shifted UEB4201 was unnecessary
for the measured extractor gain.

**Power.** Centering the shield at (0, +6) or (0, −6) increased the shared
span from four to six. In both controls its demand dropped from 200 to 175
at tick 697 and stayed there through the last reading before removal.
The shifted, gap and instant shifted cases all stayed at 200. The generator
already reported production of 500 while unfinished. These values are
public per-unit rates. [Army usage](usage.tsv) is a separate measurement.

**Factory.** At tick 122 a mobile UEL0105 appeared under construction inside
the factory in all four ordinary factory cases, including solo and gap.
The factory began drawing 20 energy and 4 mass per second then, nine ticks
after the transition under test. That [addition](extras.tsv) limits what
later usage can establish. It cannot account for a warning in the earlier
completion interval. No other addition appeared during sampling.

[Rate intervals](rates.tsv) cover each measured occupant from first sight
through its last sample. The [selected readings](samples.tsv) also show
construction progress, health and rates around completion and removal.
The last retained reading precedes removal by a scripted action within the
same tick. The immediate reading follows it. The final reading comes ten
ticks later. The survivor's reported rates at all three readings agreed in
each case. A removed partner's subsequent rate cannot be observed.
All four solo cases retained the same two samples at the comparison tick
without removing an actor. The instant cases have several phase labels at
tick 10. Their preceding sample is tick 9.

## Verification and limits

The [29 recordings](trials.tsv) used separate directories and stopped at
the configured limits without a game result. Each recorded one command
source, advances and checksum reports. The 24 construction orders came
from the scenario. The five instant cases issued no orders. The pilots
used 3,000 beats. Calibrated stops were 245 for storage and factory, 495
for shields and 845 for power. Instant trials stopped at 95.

- Every reader matched all live states and scheduled checks of its server.
  The [lane totals](checks.tsv) were 22,954 live states and 465 checks.
  The readers produced 23,349 states and 490 checks including their tails.
  The five pairs of ordinary repeats had identical live lane digests.
- All 488 [recorded reports](reports.tsv) matched the corresponding reader
  check. Of these, 23 came after the configured stops. In `w1-repeat` and
  `w1-gap` the reader also calculated beat 250 without a recorded report for
  it. Both live runs stopped at 245. No live scheduled report was missing.
- Both roles agreed on the full sequence of 59,012 public markers across
  9,733 sample sets. Repeats agreed on that sequence as well.
  [Warning totals](warnings.tsv) include 145 server and 203 reader warnings,
  with one preference warning per role per run and the rest classified as
  other warnings. No line named either adjacency callback. No unclassified
  fault remained. The [access summary](access.tsv) records the checked
  reader mounts and registry digest.

The [original match](../T64/findings.md) used sim-26, multiple armies and a
longer construction history. The lab used sim-29, a single army, standing
partners created complete, a UEL0309, remote supplies and a flat scene.
It matched local offsets and standing status at completion. It did not
recreate absolute ticks, prior adjacency history or the precise fraction on
the preceding tick. A change in a resource rate shows an operating effect.
It cannot identify the original callback arguments or the missing table key.
A quiet log cannot establish whether a particular callback ran successfully.
These observations provide no basis for changing release criteria.

The [protocol](README.md), [case generator](plan.mjs) and [scenario](scene.lua)
define the experiment. From the project root run
`node --test spec/reference/fixtures/T68/plan.test.mjs spec/reference/fixtures/T68/verify.test.mjs`.
The offline checks compare the screened tables, original windows, geometry,
role counts, script identities, rates and controls. They include deliberately
invalid records. Raw captures, state lanes and process logs remain private
under the [evidence boundary](../../rights.md).
