# T519 · Two riders and five death actions

Use [the carrier experiment](../../../changes/2026-12-31-alternate-riders.md)
and the [paired runner](../../../../tools/differential/README.md).
All 11 [pairs](pairs.tsv) used the flat field, seed 9821 and loss
of URA0104 at tick 250. Each ordinary script has an observed
counterpart. The two arms agree on 5,511 common states and views,
121 checks, 53,979 entries and 148 common markers. Attachments
occur at 41 for XAL0305 and 43 for URL0106.

The [native recordings](native.tsv) and [command receipts](commands.tsv)
identify every script and recording. Both source and playback log
one script fault per case. Each command receipt also records two
unsupported OwnerID issues. The recordings contain all 11 scheduled
reports through 500. No case finishes a match in this interval.

## Where the runs separate

The [unmodified comparisons](trials.tsv) on sim-109 and sim-110
give the same results. Each has 14 live matches and 13 with
matching ordered observations, out of 22. There are 1,622
unequal state rows, 32 unequal checks and 8,087 marker differences
per edition. The first bad scheduled check in each live failure
is at 300. Script tick and completed state use separate clocks.

| Rider and preceding scouts | Death | First unequal observation | First unequal beat | Unequal states per arm |
| --- | ---: | --- | ---: | ---: |
| URL0106, 0 through 5 | 246 | none | none | 0 |
| URL0106, 6 | 245 | 265, slot 0 | 272 | 229 |
| XAL0305, 0 | 290 | 37, slot 5 | 272 | 171 |
| XAL0305, 1 | 290 | 37, slot 5 | 272 | 223 |
| XAL0305, 2 | 289 | 37, slot 5 | 274 | 188 |
| XAL0305, 3 | 288 | 37, slot 5 | none | 0 |

For [URL0106](light/first.tsv) group 247 agrees. Group 245 changes
the [helper birth](light/paired-sinkers.tsv) and its [reattachment](light/paired-reattach.tsv).
At tick 277 slot 5 is above the [water surface](light/paired-water.tsv)
on the reference. The candidate spends draw 31 on lifetime 138
and draws the wait next. Restoring only the root fixes helper
birth but changes a [different branch](light/root-water.tsv) at
tick 265. Slot 4 falls below the surface. Draw 13 gives lifetime
119. The first unequal beat moves to 273, with 228 different states.

For [XAL0305](heavy/summary.tsv) all four probes differ on
[the fold](heavy/early.tsv) before boarding. Restoring only the
roots of 289 and 290 recovers live equality for the first two
pairs. With two scouts the [slot 11 timer](heavy/root-water.tsv)
at 267 takes lifetime 101 at draw 18 instead of a wait. That
treatment differs on 226 states from beat 275. All required death
paths recover the eight live comparisons but leave 5,971 unequal
markers. With three scouts the unmodified case already agrees
in live state and has 1,635 unequal markers.

## Reproduce the intervention

Rebuild the [bindings](bindings.tsv) using [inputs](inputs.tsv)
and [binary32 columns](values.tsv) per [T521](../../../changes/2026-12-31-rider-controls.md).
Check the five file identities and the 118,768-byte total for
`both` in the [layer register](files.tsv). The action file order
and source selections are distinct from the track order. Keep the
prior root for 288, and the unchanged 246 and 247 controls.

The combined diagnostic layer over sim-110 recovers all 22 live
and ordered comparisons. It matches 11,022 states and views,
242 checks, 107,958 ordered entries and 25,206 markers including
549 recorded helper calls. All 242 stored reports agree.
All 22 have [view and entry differences](tails.tsv) beyond 500.
These results describe a diagnostic overlay. An installed edition
requires its own run.

## Observation timing

The [body comparison](heavy/body-fit.tsv) includes both reference
and candidate positions and forward vectors. During hoist and
pre-attachment fold, use the preceding body pose for the observed
slot with the current action phase. This accounts for 320 samples
at ticks 33 through 40, bringing the reconstruction to 18,785
of 18,785. The [144 consumer rows](heavy/consumer-stages.tsv)
include intermediate rest, fold, death and parent values.

The same timing check on [T516](../T516/README.md) resolves 60 of
230 early differences. The [two probes](lift/totals.tsv) now agree
on 4,165 of 4,335 samples in the offline reconstruction. Among the
remaining 170, [20 agree on XYZ](lift/fit.tsv) and differ on the
forward vector. This reconstruction uses a subset of active controls.
It does not measure a new live divergence. The [candidate timer](light/paired-consumer-stages.tsv)
at tick 289 on URL0106 slot 6 also has a forward discrepancy. Its
branch does not occur at that tick on the reference.
