# T697 · Installed sim-131 qualification

Build [sim-131](../../../reproduction/sim-131.md) and verify the
[two actions](../../../reproduction/sim-131-changes.tsv). Use the
[T684 recordings](../T684/README.md) plus ten new cases. Keep
[synchronous logging](../T654/README.md) and the same pinned tools.
The installed reader runs without diagnostic overrides.

## UAL0301 release

In [T691](../T691/README.md), the build starts either just before
the release clock advances or after it has stopped. The [T694
orders](../T694/README.md) exercise three intermediate times.
All five probes now match, correcting 2,240 and 3,366 observations
respectively. The [first differences](first.tsv) begin at tick 40
on slot 6. The first build requests use slot 18. Preserve the
separate controller timing and the observed target selector.

The [ten focused readings](focus.tsv) cover 3,810 states, 80 checks,
123,954 entries and 12,970 markers. They include 7,230 point readings,
ten builds and five observed sources. All 30 requests match.
Both [actions loaded](attachments-loads.tsv) in each recording.
The [comparison](attachments.tsv) and [75 observations](exercises.tsv)
separate the effect corrections from the unchanged live outcomes.
The measurements cover effect requests. Native beam hits remain open.

## Playback

All 2,104 [recordings](recordings.tsv) agree on live states, checks,
views, ordered simulation entries and markers. Compare the
[change counts](comparison.tsv) and [shutdown results](shutdown.md)
separately. Short scripted cases have no resolved army results.

## Excluded attempts

The installed-file watcher reported changes under `content/props`
in groups 1n and 2j. Exclude both attempts. The next six checks
reported notifications for three map paths, two effect paths and
the manifest. A separate observer saw 4,727 last-access notifications
during part of that interval. A second observation an hour later
recorded 7,511 distinct paths, all under the last-access filter.
The exact cause of the first two notifications remains unconfirmed.

Keep all checks enabled. After a preflight scan and two complete
guarded scans of all 6,575 files, fresh runs of 1n and 2j supplied
the 46 and 38 accepted readings. The second interval also passed
a full preflight and both guarded scans. A separate disk-space
pause before group 3g produced no comparison. Resume that group
on a fresh output path after checking the reserve.

## Coverage

The [inventory](sim-131.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,595
match, 100 are blocked and 3,438 remain untested. 199
candidate paths group under 170 first unequal ancestors. 93
observed action paths retain unequal channels. Test these candidates
at actual consumers before inferring any play differences.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
Twenty probes cover 4,385 poses and 72 projectile births.
Retain the [shared XRL0302 fault](quarantine.tsv) separately.
These local tests leave service and unrestricted simulation open.
