# T99 · The unequal check moved with removal 11

The [preregistered comparison](method.md) put one removal and one
payment at the same scheduled beat on separate recordings. The
child-only arm differed at 300 only on the removal recording. Both
child readers agreed on that result. The clean and sampled reference
and empty readers agreed throughout each comparison.

| Order | Move | Work | First to last removal | Removal 11 | Payment 11 | Unequal child checks | Advances |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 183 | 184 | 268 | 270–309 | 300 | 301 | 300 | 374 |
| 182 | 183 | 267 | 269–308 | 299 | 300 | None | 372 |

Both servers stopped by request at 360. Neither reached a natural
result. Each recording contained all eight reports. The report for
beat 300 followed advance 305 in the first and 303 in the second.
The [recording identities and measured positions](observation.json)
keep these separate from simulation time.

## What changed

In each of the eight child versus control comparisons per recording,
only state and view 113 differed. The same 14 ordered updates in
lane `e2` differed. Counting the first field as zero, only field 9
of the view row changed. Army digests agreed. For both cases the
reference group model stayed mounted. Only the three child models
came from the independent edition in the child arm. A split marker
cannot independently confirm each child's type.

All [sampled arms](readers.tsv) agreed at the 351 measured ticks.
Inventory losses, offer changes and erasures occurred together for
each of 14 children. Both resources increased one tick later. Moving
the request a tick earlier moved every erasure a tick earlier by
child key. The 172 common ticks before either request and 178 ticks
aligned to the two orders matched. The extra wait at 182 in q183
and the last tick at 360 in q182 introduced no new activity.

The [30 paired comparisons](comparisons.tsv) include shared shutdown
rows. Each extra packet came after both state streams and contained
two entries. Nine pairs had one at 379 on q183 and eight pairs had
one at 377 on q182. These are pair counts, with the same reader
used in several pairs. The six readers per case produced 4,512
states, 96 checks, 4,543 packets and 17,906 entries in total.

## Rejections and checks

The first q183 reference checker expected the replay tag next to the
fix mask. The engine names the source after the version, before that
mask. The original rejection remains recorded. A separate checker
required one exact version 3840 line, a game-data source on the server
or replay source on a reader, mask 0x1F from the launch record and
the known preference fault before this line. It rejected altered
markers and warnings. It rechecked the same closed live and clean
reference outputs before sampling. No process was repeated.

Only the two q183 child readers exited 1. Each reported the same
single mismatch at 300 with the measured digests. All other processes
exited zero. Each had the seven expected baseline warnings. A separate
raw audit rechecked the ordered commands, reports, identities, model
reads, pair boundaries, lifetimes and payment times. It rejected 28
altered cases. The [portable tests](observations.test.mjs) check the
screened counts and release decision. They cannot replay the private
captures.

## Remaining question

The first result rules out a mismatch confined to beat 250. The held
result rules out any tick during active work at 300. Removal is the
only survivor of the [three predictions](plan.json). Together with
[T91](../T91/timing.md) and [T97](../T97/findings.md), the unequal
checks still sample only removals 10 and 11. A separate test sampling
removal 12 could reject the ordinal restriction. No such case was
run here. This small private control establishes no underlying cause,
standalone compatibility, native replay exchange or service result.
