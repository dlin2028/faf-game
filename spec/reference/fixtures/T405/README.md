# T405 · Terrain impacts in two aircraft

Follow the [trial contract](../../../changes/2026-12-29-crash-trials.md)
on the generated beach. [Declarations](watch.tsv) identify twelve
selectors and [numeric paths](anchors.tsv) identify their contributing
points. The initial [reference trigger](trigger.tsv) has a separate
[recording](trigger-pin.tsv). Keep that observation outside the totals.

## Reproduction

From the repository root generate three batches in order. Replace
`$cases`, `$work` and `$output` by fresh directories for each batch.
Use `crashPilot`, `crashRest` and `crashContact` for `$family`.
These select the pilot, variations and contact rows respectively.
Use the [same runtime](../../runtime-inputs.tsv) in each arm.

```powershell
node tools/differential/main.mjs plan --family $family --out $cases
```

The specification reviewer records and checks the two arms in a
private workspace. Keep recordings and raw traces private.

```powershell
node tools/differential/main.mjs reference --cases $cases --work $work --game $game --faf $faf --bin $bin
```

Use the sealed reference job receipts and the same generated cases
for the installed candidate check. Supply the manifest hash for the
specific kit. Keep the three work directories in batch order and
supply their corresponding candidate reports in the same order.

```powershell
node tools/differential/main.mjs run --cases $cases --work $work --bin $bin --kit $kit --pin $pin --out $output
node tools/differential/main.mjs compare --work $w1 --work $w2 --work $w3 --kit $kit --pin $pin --out $total $r1 $r2 $r3
node --test tests/differential-crash.test.mjs
```

## Observed results

The [sim-94 baseline](sim-94.tsv) uses manifest `4efaef2a2efb11ffc35c485b8a99cee17ce7b1f1fb159c805ff7023820dc3272`.
The [installed sim-95 candidate](sim-95.tsv) uses `0bdc86955bcdb57893c072072a30f32a337734bdefe2e66a20cf444afac558d5`.
The latter includes the four XSA0402 point corrections. Both runs
used unmodified kits with no intervention layer. All ten pairs
agreed between ordinary and observed arms on common live behavior
within each provider.

| Measurement | sim-94 | sim-95 |
| --- | ---: | ---: |
| Live trials equal | 12/20 | 20/20 |
| Ordered event streams equal | 15/20 | 20/20 |
| Unequal live states out of 2,020 | 740 | 0 |
| Unequal scheduled checks out of 60 | 16 | 0 |
| Unequal aligned points out of 1,456 | 224 | 0 |
| Native mismatches | 16 | 0 |

On the first XSA0402 trial the reference reported slot 3 at 5
and 2 at 6. Sim-94 reported 4, 5, 2 and 3 at 8. The ordinary
state first differed at 5 and the first unequal scheduled check
was 50. The default half-turn on this actor exposed a pose
difference without a live divergence. UAA0310 supplied passing
controls. All [25 callbacks](contacts.tsv) and the
[12 distinct points](roster.tsv) were observed on the reference.
All matched on sim-95. Sample clearance records the preceding
observation and may have either sign at a real contact.

Join each row to its corresponding `*-native.tsv` by ID for the
recording and script digests and to `*-paired.tsv` by base ID and
arm for the sealed manifest. Paired reference receipts compare the
positive script interval. Installed totals include initialization
and the check at zero. Per job `live` and `events` are equality flags.
Calls are ordered tick/slot pairs. `entryUnequal` counts unequal
or missing ordered rows per tick, which can exceed the reference
row count when the candidate emits additional rows. Point comparisons
align by tick and slot. A dash records an absent event or difference.

The sim-95 live comparison includes 94,728 ordered reference entries
and 2,020 views. Reader tails after tick 100 still differ on 99 views
and 396 entries with zero state differences. No sim-95 run matched
all tails. Both reference arms registered one fault per job. Preserve
these observations separately from live agreement and natural game
outcomes. The trial covers two actors, four headings and five placements
per actor including the repeated pilot location at the half-turn.
