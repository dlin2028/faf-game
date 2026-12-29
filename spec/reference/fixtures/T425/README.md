# T425 · Installed transfer controls

Compare sim-96 to sim-97 on identical T305 recordings. Use
[the paired procedure](../../../../tools/differential/README.md)
with the pinned runtime and each suite's original commands, field,
seed and probe flag. The 106 batches contain 543 ordinary jobs
and 543 probes. Use one occurrence of each job and recording.
Run repeats separately.

The [group counts](comparison.tsv) cover the 648 jobs through
[T412](../T412/sim-96.json) and additions from T410, T416,
T418, T419, T421, T422 and T424. Group numbers identify the
contributing fixture. They do not specify execution order.
The [changed results](changes.tsv) give the first unequal live
and observation rows of the older run. A dash records no observed
difference in that category.

## Repeat on Windows

Create the private batch plan as described for `rerun`. Set
`before` to the [historical sim-96 manifest](../../../reproduction/sim-96.md)
and supply the paths to each case directory, its screened reference
and the completed older batch. For previously completed target
runs provide `currentBatch` on every row and use `delta`.
Both commands validate identities and recompute the comparisons.

```powershell
$tool = 'tools/differential/main.mjs'
$pin = '0a41d2c41afec743347e351e3ba21d85b1453c1c95e32bd726921faf447372bb'
node $tool rerun --plan C:/lab/transfer.json --kit out/sim-97 --pin $pin --bin .tools-build/src --out C:/lab/transfer97
node $tool delta --plan C:/lab/completed.json --kit out/sim-97 --pin $pin --out C:/lab/rescore97
```

## Results and limits

All pairs agreed across their common markers and live streams.
The [installed result](sim-97.json) recovered 50 live comparisons
and 76 ordered comparisons with no losses on either. The corrected
streams include 12,094 previously unequal states, 310 checks and
90,260 ordered rows. These are observed differences within their
respective windows. Shifted ordering can affect many later rows.

| Stream | Equal through the live boundary | Unequal after the boundary |
| --- | ---: | ---: |
| States | 501,466 | 0 |
| Computed checks | 11,030 | 0 |
| Views | 501,466 | 7,164 |
| Ordered view entries | 6,571,326 | 58,578 |

Only 23 jobs also match their reader tails. Nine gained strict
agreement. [One firing probe](fire-tails.tsv) lost it. The first
unequal view was at 215 following the 200 cap. Repeating the
identical reader and recording gave one, one and seven unequal
view rows after the boundary. All states and computed checks still
agreed. Keep the strict loss open.

[Six stored reports](reports.tsv) were missing in five recordings.
Replaying the four non-docking files reproduced their missing reports.
A different docking recording of the same job supplied both reports.
Keep both file identities and the original gaps.

The [transport set](verified-totals.json) independently checks
[69 distinct ordinary files](unique-ordinary.tsv) and 20 instrumented
readers. These and the longer AI recordings do not enter the
1,086-job comparison. The test families cover 398 of 675 IDs.
The attachment screen still has 737 candidate paths grouped by
476 first unequal ancestors. Structural leads alone do not establish
a divergence. T426, T429 and later families are outside this set.
