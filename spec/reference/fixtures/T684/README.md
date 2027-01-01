# T684 · Installed sim-130 qualification

Build [sim-130](../../../reproduction/sim-130.md) independently.
Confirm the [two changes](../../../reproduction/sim-130-changes.tsv)
and verify the installations before and after the run. Use the
[T674 inputs](../T674/README.md) and six additional recordings in
three [batches](recordings.tsv). Use [synchronous logging](../T654/README.md).
No diagnostic override is mounted on the installed reader.

## Support commanders

In [T679](../T679/README.md) the UEF support commander folds during
pickup. The installed change corrects 2,268 earlier point observations.
Head 9 was already exact at the measured assignment and shot. In
[T685](../T685/README.md) the Cybran support commander has 608
changed observations on pickup and another 720 for the held case.
The two leg chains correct those readings. Preserve the
[head omission](../T687/README.md). The first comparison plan
included the head intervention. The qualification below uses the
verified leg-only intervention for its Cybran control.

The three probes match all 3,596 [previously unequal readings](first.tsv).
Both installations already agreed through the live cutoff for these
recordings. The [six focused reads](focus.tsv) cover 2,286 states,
48 checks, 77,552 entries and 20,085 markers including 12,808
point rows, 2,076 target rows and 11 projectile births. Each
[loads one changed action](attachments-loads.tsv). Compare the
[broad readings](attachments.tsv) and [24 observed uses](exercises.tsv)
separately from late output.

## Playback

All 2,094 [comparisons](comparison.tsv) agree through playback. The
[shutdown analysis](shutdown.md) separates missing reports from later
differences and repeats each pair whose strict verdict changed.

## Excluded attempts

The installation watcher reported events under `content/props`
in group 2l and `content/effects/entities/sphere01` in 3n. Reject
both attempts. Two subsequent verification runs also reported
events, on a map scenario and a unit texture. Preserve these four
attempts separately. The cause remains unconfirmed. Two complete
scans under the same watcher then passed for all 6,575 files.
The fresh runs of 2l and 3n supplied the 44 and 46 accepted
recordings. No result was admitted from the rejected attempts.

An earlier storage step for group 3a lacked its archive directory.
The completed comparison was retained and checked again after
creating the directory.

## Coverage

The [inventory](sim-130.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,595
match, 100 are blocked and 3,438 remain untested. 199
candidate paths group under 170 first unequal ancestors. 94
observed action paths retain unequal channels. Test these candidates
at actual consumers before inferring any play differences.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
Twenty probes cover 4,385 poses and 72 projectile births.
Retain the [shared XRL0302 fault](quarantine.tsv) separately.
These local tests leave service and unrestricted simulation open.
