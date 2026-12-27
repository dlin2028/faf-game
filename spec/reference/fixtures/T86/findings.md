# T86 · Full Atlas matches on sim-32

**48 of 54 recordings passed strict playback.** All 54 games reached
a result. The [same-build reader](fresh.tsv) matched all 620,096 live
states and 12,430 scheduled checks. The [outcome receipts](outcome.tsv)
cover 620,204 frames, including two after each result.

## Six recording failures

The recorder stored 12,425 live reports. A02, A32, A34, A47 and A48
each lack the final live report. A39 ended at 6,699 and stored 6,700,
the only one of four post-result checks recorded. Of 12,426 stored
reports, 723 arrived at the measured beat and 11,703 later. The
[largest measured delay](runs.tsv) was 88 advances on A35.

Five fields gained a final report since [sim-31](../T81/fresh.tsv).
All five retained every live state and check. A04, A17, A35 and A42
gained 11 advances each. Only A17 stored the new report beyond the
old recording's advance count. A46 still ended at 9,467 with 9,468
advances. It stored 9,450 after advance 9,465. A longer recording
cannot explain every gain. There is no measured arrival position for an absent report. Repeat the same edition on A46 with unchanged input.
A status change at identical bounds would rule out edition changes
as a prerequisite.

## Only A29 changed live play

Across [615,796 shared states and 12,344 shared checks](compare.tsv),
the A29 servers first differed at 14,400 on both streams. Every
remaining shared sample differed, including that beat, for 30,728
states and 615 checks. Sim-32 ended at 49,427 instead of 45,127,
adding 4,300 states and 86 checks. No field ended earlier.

All [277 army results](armies.tsv) retained their team and result
string, with 138 victories and 139 defeats. On A29 team 3 still won
through army 4. All eight result beats changed. The first defeat
changed from army 1 at 27,421 to army 2 at 24,533. Seven build counts
changed, yet A29 still recorded 5,092 builds and the series 85,217.
The other 269 army rows and all 53 other pairs of reader lane and
dump digests match [sim-31](../T81/outcome.tsv).

Only A29 changed [warning counts](fresh-warnings.tsv). In each role,
selectors fell from 60 to 9 and AI faults from 16 to zero. Discarded
objects rose from 178 to 259. Across every category combined each
role lost just one warning, leaving 2,023 server and 2,096 reader
warnings. Counts cannot identify the nine requests or separate the
[two changes in sim-32](../T85/README.md). See the [staged separation](../T101/method.md) of the effect and
carrier files through 14,450. If neither
reproduces the first difference, test their interaction and verify
the repeatability of both full editions.

## Delivery and requests

The [independent command check](commands.md) reopened 108 recordings
and verified each header, source, advance and report at its original
position. Both editions used a single server source. There were no
player orders. All 54 pairs had byte-identical headers and identical
non-report commands through the earlier end. The input hash covers
the four-byte source selection and one seven-byte advance per
completed beat through that end.

Of [12,334 reports stored by both editions](delivery.tsv) within the
shared live intervals, 10,066 arrived at different advance counts.
Delivery changed on all fields, including the 35 with identical end
and advance counts. Among these, 24 with equal report counts changed
the last report position. Only the 615 A29 payloads differed. The
one later report on sim-31 and 87 on sim-32 include the A39 extra
on each and 86 more live A29 reports on sim-32.

On [A29](presence.tsv) the reader loaded all five earlier requesting
models on both editions. URA0104 rose from one load to seven.
Neither reader loaded the level-one change or the carrier model.
On each role the earlier five names accounted for 60 sim-31 warnings
and zero sim-32 warnings. Nine calls still failed on seven other names.
The traces cannot prove that a unit made a particular request.
[T100](../T100/method.md) tests calls directly.

## Two predictions from T81

The [recording size prediction](../T81/findings.md) held for all 54
pairs. The change in bytes equaled seven times the change in advances
plus 23 times the change in reports. Advances alone changed on 14
fields, reports alone on one and both on five. Of the 34 equal-size
pairs, 24 changed the position of the last report. Total size rose
by 33,012 bytes.

A29 was the only test of the first differing scheduled check. Its
first state difference fell on the schedule. This series leaves
rounding to the next check untested. A future off-schedule change
followed by a matching check would falsify that prediction.

Run `node --test series.test.mjs` here to verify the screened tables
and seven negative controls. Run `node --test commands.test.mjs`
for the command and model tables. These local FAF 3840 tests used independent
Atlas fields. They establish no original-map, service or cross-client
playback result.
