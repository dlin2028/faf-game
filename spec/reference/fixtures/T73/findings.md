# T73 · Complete reports in 54 private producer tests

**All 54 diagnostic recordings passed.** The ordinary [T71 producer](../T71/findings.md)
passed 44 of those games. The [diagnostic](README.md) used a different
private server executable with the [T69 pacing option](../T69/integration.md)
enabled. Keep the standard producer, its existing rejections and the
release package unchanged. This comparison covers same-build play on
the independent Atlas fields with sim-30.

## Compare the same game

The [54 paired records](paired.tsv) cover all eight original groups.
Each pair used the identical match input, installation and reader.
All 615,796 live states, 12,344 computed checks, 108 later states and
four later checks agreed. Every end, AI role, team, build count and
individual result matched. There were 85,217 builds and 277 army
results. All 54 pairs had identical Sync and lane files, including
615,904 frames and 233,987,050 bytes of Sync payload per arm. Warning
categories and counts agreed within each pair. No additional build,
application or content fault was observed.

The [independent check](independent-check.md) decoded both raw command
streams and both outcome captures for each match. It separately checked
the copy of every report in each native recording. All 54 recording
hashes changed, including the 44 earlier passes.

* The ordinary producer recorded 12,338 reports. Of these, 11,694
  were late by up to 94 advances. It missed the final live reports
  on A02, A04, A17, A31, A32, A34, A47 and A48. A38 and A39 had
  one report each beyond the result, at beats 9,300 and 6,700.
  Both reports matched their later reader digests. They remain extras.
* The diagnostic recorded exactly 12,344 reports. Each came from
  source zero with one unit advance per preceding beat and the expected
  digest. No report was missing, extra, late or repeated. All eight
  omissions and both excesses were absent in the new run.
* Total advances changed in 50 recordings. The ordinary series had
  615,963 and the diagnostic had 615,972. In six cases the latter
  reached the permitted ceiling. Forty first closure observations
  had a pending bit of one. That bit does not measure time spent waiting.

## Differences that remain

Reader operations used the same set of paths for each operation.
The [path counts](independent-check.tsv) changed on 44 fields.
Three had equal totals for every operation. Two further pairs had
equal row totals with changed operation totals. Order differed on
all 54 fields. A count or order difference alone cannot identify a
gameplay effect. The original recordings and full traces stay private.

The reported producer elapsed times sum to 11,915,747 ms and
12,159,422 ms respectively. Reader times sum to 11,453,849 ms and
12,596,093 ms. The workers shared a machine with other jobs. There
was no matched load or randomized timing comparison.

## Reproduce and challenge

[Run and reopen](run.md) both complete series with the pinned tools.
Only on a complete, verified ledger meeting the stated conditions,
run `node screen.mjs <review-directory>` in this directory. Compare
its UTF-8 output to [paired.tsv](paired.tsv). The [screen](screen.mjs)
rechecks the review receipts and emits the common live and tail counts,
outcome identities, measured timing, status transition and signed
read and stat deltas. The [public tests](paired.test.mjs) join the
two independently screened tables to the ordinary series. A public
hash or unit test cannot replace the native observations.

To isolate the option from the changed build, use the same private
executable with the option disabled. Keep the ordinary fixed schedule
and compare the first advance at each report. One late report would
reject exact placement in that configuration. One gameplay change
would block generalizing the intervention. A pass on an AI-only
server cannot establish peer, replay-service or lobby behavior.
