# T706 · Installed sim-132 qualification

Reproduce [sim-132](../../../reproduction/sim-132.md) and check the
[two release actions](../../../reproduction/sim-132-changes.tsv) before
launch. Repeat the [sim-131 panel](../T697/README.md) and 76 additional
recordings using the same engine and [synchronous logging](../T654/README.md).
The installed reader uses no diagnostic overrides.

The first combined report stopped because the one- and three-tick
release delays each occurred on two builders. The [revised grouping](../../../changes/2027-01-01-sim-132.md#group-release-trials-by-builder)
uses the validated builder profile. The 297 batch results are unchanged.
All 1,090 pairs include one ordinary arm and one probe.

## What changed on XSL0301

Preserve the [T700 measurements](../T700/README.md) for the two
release directions. On the [T699 builds](../T699/README.md) the two
probes recover 5,244 observations. The [four focused reads](focus.tsv)
cover 1,524 states, 32 checks, 49,512 entries, 8,920 markers, 6,578
points, four builds, two observed sources and ten requests.

During [the turn on the slope](../T717/README.md), early and late
redirects recover 7,272 observations. The probes gave 23 and 29 treads
on sim-131. They give zero and one on sim-132. The remaining tread
belongs to the late branch. The [load records](attachments-loads.tsv)
show both actions once per recording. The [eight comparisons](attachments.tsv)
and [exercises](exercises.tsv) capture this change. No live state,
computed check or ordered entry changed as a result.

## What remains different

All 2,180 [recordings](recordings.tsv) match live state, views, checks
and ordered simulation entries. 2,179 also match every event marker.
The [URS0201 layer transition](../T701/README.md) still differs at
2,949 diagnostic points across 18 slots during action 273. Its first
[unequal marker](first.tsv) is row 57 at tick 6 on slot 2, coordinate X.
Actual contacts and shots matched. No gameplay effect from these
positions has been demonstrated. Keep the probe unequal. Compare
[changes](comparison.tsv) with [playback and shutdown](shutdown.md).
Short scenarios end before an army result.

## Qualification boundaries

The installation guard rejected two attempts at group 1f. Neither
attempt counts. The additional file observer identified last-access
notifications on 7,511 paths in the interval. It did not establish
the cause of each earlier notification. Fresh playback after preflight
and two guarded scans provided the accepted 48 recordings.

The guard also rejected group 3o at content/props. The first
recheck stopped on a map file. An independent observer saw only
last-access changes on 7,511 paths. Keep the rejected output separate.
A new preflight and both guarded scans verified 6,575 files. All
48 fresh reads passed the guard. Disk reserve pauses made no
comparison. All checks remained enabled.

## Coverage

The [inventory](sim-132.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,673
match, 100 are blocked and 3,360 remain untested. 199
candidate paths group under 170 first unequal ancestors. 91
observed action paths retain unequal channels.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
The [XRL0302 activation fault](quarantine.tsv) is shared. These
local checks leave ordinary service and unrestricted simulation open.
