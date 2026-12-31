# T602 · Eight Neroxis matches with nine to sixteen AI players

Both writers reached natural game end in every [trial](trials.tsv).
All 32 native reads agree on live states, checks and timed results.
Seven games also agree on every recorded counter. In Fourteen the
Player reader reports an extra decal addition and removal. Script
faults occur on both providers. This is a local comparison with
pinned headless tools. It cannot certify the public lobby or ordinary
desktop replay exchange.

| Seats | Live states | Checks | Reports at different offsets | End | Script faults per process |
| --- | ---: | ---: | ---: | ---: | ---: |
| [9](nine.json) | [17,704](nine.tsv) | 355 | 159 | 17,703 | 37 |
| [10](ten.json) | [18,188](ten.tsv) | 364 | 243 | 18,187 | 55 |
| [11](eleven.json) | [14,740](eleven.tsv) | 295 | 157 | 14,739 | 22 |
| [12](twelve.json) | [17,932](twelve.tsv) | 359 | 152 | 17,931 | 60 |
| [13](thirteen.json) | [16,180](thirteen.tsv) | 324 | 151 | 16,179 | 28 |
| [14](fourteen.json) | [17,544](fourteen.tsv) | 351 | 185 | 17,543 | 16 |
| [15](fifteen.json) | [16,444](fifteen.tsv) | 329 | 138 | 16,443 | 57 |
| [16](sixteen.json) | [17,720](sixteen.tsv) | 355 | 175 | 17,719 | 156 |

## Reproduce

Use the [T600 installation](../T600/README.md), the eight
[T599 setups](../T599/setups.tsv) and the [comparison procedure](../../../changes/2026-12-31-higher-rosters.md).
The simulation seed is 4165. The four generator seeds are separate.
Use an empty destination per game. From the project root, with a
private directory in `$lab`, the installation side runs with

```powershell
foreach ($name in 'nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen') {
    node tools/neroxis-rosters.mjs 'out/Neroxis 118' (Join-Path $lab $name) $name
    if ($LASTEXITCODE) { throw $name }
}
node --test tests/neroxis-higher.test.mjs tests/neroxis-rosters.test.mjs tests/neroxis-seats.test.mjs
```

The reference reviewer uses the recorded [mounts](mounts.tsv) with
independently generated fields. Each reference and Player writer
supplies one untouched replay. Read both in both providers. In the
[process table](identities.tsv) refOnPlayer means reference recording
with Player inputs. Its converse is playerOnRef. Both use the same
pinned reader executable. Compare the [terrain digests](access.tsv),
[actual map requests](field-operations.tsv), ordered provider lists
and full typed headers. The reference writer and first reference
read have retrospective timing in Ten and supplemental timing in
Sixteen. Those four original launch receipts lack the budget field.

## Results

Each provider agrees on 136,452 live states and 2,732 checks. Both
writers stored all expected reports, 5,464 in total. Report payloads
and sources agree, with 1,360 changes in byte position. All command
streams through end agree. In Thirteen the reference writer includes
[nine extra advances](tail-advances.tsv) after game end. No reader
published an extra tick from them. All four readers per case produced
the same two shutdown states. The offline tests rebuild the commands
and compare every state and checksum digest. Native recordings remain
private. All 32 [negative controls](controls.tsv) were rejected.

The same 100 player [results](events.tsv) occurred at the same ticks.
Odd-numbered players won each game. Four reads agree on the [initial
updates](initial.tsv), score, [resource totals](resource-checks.tsv)
and [ordered samples](samples.tsv). The comparison covers 72,445
reclaim records, 9,662 score publications and 117,061 per-army resource
rows per route. All 56 blocking props resolve by [identity](blocker-identities.tsv)
and [mass history](blocker-mass-history.tsv). In Nine and Ten, two
nonblocking rocks share XZ with blockers. Their saved rotations were
not recorded. The [run-ahead counts](path-phases.tsv) differ in 254
phases. No individual path query was checked by those counters.

## Discrepancies

In Fourteen, the first unequal lane byte is 1,028,583. For both
recordings Player reports 577 decal additions at beat 12,250 and
562 removals at 12,290. Reference reports 576 and 561. These
[two cells](lane-differences.tsv) were the only differences in 17,546
rows. Compare the [context](lane-context.tsv) with the [independent
reader signatures](lane-observations.json). The 15,761,733-byte
synchronization stream still agrees. The ordinary counters do not
identify the unit. Keep any instrumented attribution separate.

The 48 processes recorded [4,756 warnings](warnings.tsv), including
2,586 script faults. Compare their [sequence digests](warning-order.tsv)
by writer and reader. The [follow-up classification](warning-details.tsv)
resolves 24 initially unclassified records in Nine, Eleven and Twelve.
Classifying an error leaves it in the total. Matching outcomes in
these eight games cannot establish fault-free execution or broader
simulation compatibility.
