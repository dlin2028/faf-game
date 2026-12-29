# Sim-96 · Aircraft and naval water contact

Sim-96 brings S09 into agreement through beat 26,303 on its
original stock field. All 17 games across T358, T360 and T387
now match live states, computed checks and timed army outcomes.
The [new docking cases](../reference/fixtures/T410/sim-96.tsv)
still show a live divergence at 93. Keep T410 and later
experiments separate from the regression totals below.

## Build and reproduce

```powershell
.\build.ps1 -Edition sim-96 -LocalLauncher -Output 'out\Impact Lab'
.\build.ps1 -Edition sim-96 -LocalLauncher -Output 'out\Impact Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-96 'out/Impact Lab/content' --exclude-root field --exclude-root maps
node --test tests/water-impact-controls.test.mjs tests/event-controls.test.mjs
```

Use a fresh directory and the [pinned runtime](../reference/runtime-inputs.tsv).
The default remains sim-32. See the [input specification](../changes/2026-12-29-impact-selection.md)
for local units, binding and boundary conditions. Use the signed
rest inputs for XSA0303 slots 2, 3 and 6 and the 21 measured
channels for groups 178, 279, 441 and 442. Keep the previous
model designs, action durations and all engine logic.
Only [five generated files](sim-96-changes.tsv) change.

Both [assembly paths](editions.md) produce 6,365 generated files
and 2,690,188,365 bytes. The historical kit has 6,570 files
and 3,490,165,966 bytes. The independent kit has 6,556 files
and 3,489,978,698 bytes. Independent reproduction needed a fresh
copy after disk capacity checks and a failed write. Repeating
with uncompressed scratch space and compacted map outputs
verified the installation twice. The prior verifier rejected
the changed UES0202 action. Both launcher plans passed on
Windows PowerShell and PowerShell 7.

For the [change file](../forms/editions.md#change-file), expand the
11,420,525-byte gzip member to 64,205,649 bytes and verify the
complete LF-delimited file against [edition.json](../forms/sim-96/edition.json).
Both encoders agree on 1,437 models and 335 actions, 135,242,588
bytes in all.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198` |
| Local | `cb5217664faa5514bd3aed9e47e247959276e2a48d508119d59eadf9bf4af04b` |
| Native | `c1f93617f6ad68a1ca0e0dcb51a52cb41b1ba4e3ba3270fe8c2998edc5809a96` |
| Independent | `7dcf3bdf2a1983a1a5928996cb11ad01957522f21cb88e826d80af2461f1cb08` |

## Paired checks

Run the [differential suite](../../tools/differential/README.md)
against the historical manifest. The [combined report](../reference/fixtures/T412/sim-96.json)
covers 324 neutral pairs, 1,469,881 sampled points and 2,826
projectile births. Of 675 registered IDs, 326 were exercised.
The operation inventory has 1,266 matches, 100 blocked cases
and 4,767 untested cases. It also has 768 structural candidates
grouped into 492 first differences. A candidate can remain
unobserved even if the model was loaded.

| Set | Live and ordered | States | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| [Through T405](sim-95.md#paired-trials) | 550/550 | 239,930 | 5,274 | 3,369,258 |
| [T407](../reference/fixtures/T407/README.md) | 18/18 | 8,118 | 180 | 52,482 |
| [T408](../reference/fixtures/T408/README.md) | 80/80 | 36,080 | 800 | 253,660 |
| Total | 648/648 | 284,128 | 6,254 | 3,675,400 |

T407 recovered four failed live runs, 374 states and 26 checks.
T408 recovered ten observation streams, including 41 unequal
points. All 83 water actions now have a positive test in this
scope. Only 13 jobs also match shutdown tails. The tails differ on
4,345 views and 32,232 entries. Three missing stored packets in
earlier recordings remain missing. One T408 submarine probe lost
tail equality. On T410, 114 of 116 additional docking jobs match
live and 115 match their ordered observations. The two URA0302
failures account for 716 differing states and 16 checks.

## Ordinary readers

T288 uses independent fields. T289, T358, T360 and T387 use
private stock inputs. The earlier T246 recordings retain their
own writer disagreements. Count reader agreement separately.

| Set | Aligned | Equal live states | Equal computed checks | Equal timed results |
| --- | ---: | ---: | ---: | ---: |
| [T246](../reference/fixtures/T246/sim-96.tsv) | 54/54 | 566,688 | 11,360 | 117 |
| [T288](../reference/fixtures/T288/sim-96.tsv) | 54/54 | 606,376 | 12,150 | 277 |
| [T289](../reference/fixtures/T289/sim-96.tsv) | 54/54 | 659,136 | 13,210 | 277 |
| [T358](../reference/fixtures/T358/sim-96.tsv) | 5/5 | 58,892 | 1,179 | 16 |
| [T360](../reference/fixtures/T360/sim-96.tsv) | 6/6 | 121,528 | 2,433 | 30 |
| [T387](../reference/fixtures/T387/sim-96.tsv) | 6/6 | 99,380 | 1,991 | 32 |

T246 had 25 natural finishes and 29 exhausted recordings. The
initial run counted 11,247 historical verdict mismatches against
the earlier 11,246. [Repeating A07](../reference/fixtures/T246/sim-96-repeat.tsv)
changed its verdict count from 178 to 177. Both runs emitted
177 desync reports with identical state, check and order streams.
The cause of the verdict discrepancy remains open.

T288 and T289 ended naturally with 46 and 47 strict source matches.
On the 17 longer games both readers also had 455 script faults.
Of 5,603 computed checks, 5,601 matched stored packets.
S16 had an extra report at 14,150. S46 lacked 16,450 and S09
lacked 26,300. S09 recovered all 7,585 previously unequal
states, 152 computed checks and eight timed army results. The
prior 151 reported desyncs fell to zero. The later
[water reading](../reference/fixtures/T412/S09-21785-water.tsv)
also needs the correct prior attachment.

The 257 combat tests matched 74,584 states, 1,654 checks and
887,213 entries. The 229 short AI cases matched 18,113 states and
578 checks. T03, T04 and T07 matched 17,795 scored states and
358 checks. The eight T114 cases matched 488 live states,
16 checks and 120,184 entries.

[Transport checks](../reference/fixtures/T412/verified-totals.json)
cover [69 distinct recordings](../reference/fixtures/T412/unique-ordinary.tsv)
with 31,809 live states, 690 checks, 387,534 entries and 546
markers. Twenty observer runs agreed on 4,385 points and 72 births.
The capped readers did not require retries. Preserve tail results
separately from these live observations.

The [compatibility requirements](../GOAL.md) remain open for
standalone stock fields, service interoperability, replay exchange,
complete coverage and distribution clearance.
