# Sim-95 · Naval contact, satellite launch and aircraft impact

Sim-95 brings S50 into agreement through its final result and moves the
first unequal S09 state from 17,532 to 18,719. All 550 installed
comparisons through T405 agree on live states and ordered events.
A [new water-impact test](../reference/fixtures/T407/README.md)
reproduces four live failures outside that set.

## Reproduce the installation

```powershell
.\build.ps1 -Edition sim-95 -LocalLauncher -Output 'out\Event Lab'
.\build.ps1 -Edition sim-95 -LocalLauncher -Output 'out\Event Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-95 'out/Event Lab/content' --exclude-root field --exclude-root maps
node --test tests/event-controls.test.mjs tests/differential-air-water.test.mjs
```

Use the [pinned packages](../reference/runtime-inputs.tsv) and a new output
directory. The default remains sim-32. The [30 changes](sim-95-changes.tsv)
affect two models and 28 actions. Apply the signed controls for
[naval variants](../changes/2026-12-29-naval-alternates.md),
[sinking points](../changes/2026-12-29-observed-sinking-points.md),
[orbital control](../changes/2026-12-29-orbital-control.md) and
[satellite release](../changes/2026-12-29-satellite-release.md).
Include the [observed clock](../reference/fixtures/T403/animation-timing.tsv)
for group 298. On XSA0303 use slots 4 and 5 at
[water contact](../changes/2026-12-29-submerged-aircraft.md).
On XSA0402 apply [impact controls](../changes/2026-12-29-air-crash.md)
at 2 through 5. Keep the generated shape and the engine's own
aim, water, collision and random operations.

Both [assembly paths](editions.md) agree on 6,365 files and 2,689,691,849
bytes. The historical kit has 6,570 files and 3,489,669,450 bytes.
The independent kit has 6,556 files and 3,489,482,182 bytes.
The initial independent copy exhausted space. A fresh verification
passed and the previous edition's verifier rejected the new kit.
Both launcher plans passed on Windows PowerShell and PowerShell 7.
Stage [the overlay](../forms/editions.md#change-file) as
`changes.jsonl.gz`. Expand 11,207,366 bytes to 62,892,822 bytes.
Verify the complete decoded LF-delimited stream against
[edition.json](../forms/sim-95/edition.json). Independent encoders
agree on 1,437 models and 335 actions.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `0bdc86955bcdb57893c072072a30f32a337734bdefe2e66a20cf444afac558d5` |
| Local | `07f553da9ad65f5c3d2a2066885cdf8867e2e0efe27178f621be7c9ccd39b110` |
| Native | `656948e5e46aadbe5489fc6e32edba182b09e15035d6ddcae7646e4706876384` |
| Independent | `be9ac97fbaeba45b614f6af876c9504793dfcf540e6a09fe3877665e1a7607dc` |

## Paired trials

Use the [differential runner](../../tools/differential/README.md)
with the historical manifest and the same ordinary and observed
recordings. The [combined report](../reference/fixtures/T405/sim-95.json)
covers 275 pairs, 1,463,156 point observations and 2,826 birth rows.
For 675 registrations it records 325 exercised IDs, 1,263 matched
operations, 100 blocked and 4,770 untested. The 771 structural leads
have 495 first differences. Asset presence alone cannot prove a read.

| Installed jobs | Live and ordered | States | Checks | Entries |
| --- | ---: | ---: | ---: | ---: |
| [Through T388](../reference/fixtures/T388/README.md) | 404/404 | 185,644 | 4,046 | 2,820,732 |
| [Firing and return](../reference/fixtures/T394/sim-95.tsv) | 28/28 | 8,068 | 188 | 112,690 |
| [Water choices](../reference/fixtures/T401/sim-95.tsv) | 98/98 | 44,198 | 980 | 341,108 |
| [Aircraft contact](../reference/fixtures/T405/README.md) | 20/20 | 2,020 | 60 | 94,728 |
| Total | 550/550 | 239,930 | 5,274 | 3,369,258 |

The airborne return cases first differed at 105 in sim-94. All four
now agree. Water choices rose from 40 live and 39 ordered matches
to 98 of each, clearing 13,468 differing states and 284 native
disagreements. Those trials reached 64 of 83 water actions. Aircraft
contact rose from 12 live and 15 ordered to 20 of each.
Only 17 jobs also match all shutdown tails. The other tails differ
on 3,593 views and 28,684 entries. The three missing packets in older
recordings remain missing, with separate successful repeats.

## Ordinary readers

T288 uses independent fields. The other rows require private stock
fields. Keep live equality, stored report availability and natural
completion separate. The final row counts equal individual samples
even when a game subsequently diverges.

| Set | Aligned | Equal live states | Equal computed checks | Equal timed army results |
| --- | ---: | ---: | ---: | ---: |
| [T246](../reference/fixtures/T246/sim-95.tsv) | 54/54 | 566,688 | 11,360 | 117 |
| [T288](../reference/fixtures/T288/sim-95.tsv) | 54/54 | 606,376 | 12,150 | 277 |
| [T289](../reference/fixtures/T289/sim-95.tsv) | 54/54 | 659,136 | 13,210 | 277 |
| [T358](../reference/fixtures/T358/sim-95.tsv) | 5/5 | 58,892 | 1,179 | 16 |
| [T360](../reference/fixtures/T360/sim-95.tsv) | 6/6 | 121,528 | 2,433 | 30 |
| [T387](../reference/fixtures/T387/sim-95.tsv) | 5/6 | 91,795 | 1,839 | 26 |

T246 has 25 natural finishes and 29 exhausted recordings. Keep
11,246 historical writer disagreements separate. Both T288 and
T289 ended naturally with 46 and 47 strict source matches respectively.
S50 now matches all 23,792 states and eight results. A
[clock without the measured contribution](../reference/fixtures/T403/S50-clock-results.tsv)
still fails at 21,965. S09 first failed at 17,532, then 17,558.
Restoring the [tail contact](../reference/fixtures/T404/S09-crash-results.tsv)
at 17,947 restored 88 missing creations. Installed sim-95 still
diverges at 18,719 and check 18,750 with 151 reported desyncs.
Keep the [later interventions](../reference/fixtures/T406/S09-xsa236-results.tsv)
separate. S46 retains a packet count gap.

All 257 combat cases matched 74,584 states, 1,654 checks and 887,213
entries. A temporary tool cleanup failed after two cases. Preserve
those observations and count the complete fresh batch once.
The 229 short AI cases matched 18,113 states and 578 checks.
T03, T04 and T07 matched 17,795 scored states and 358 checks.
The eight T114 cases matched 488 live states, 16 checks and 120,184
entries with zero differing live rows.

[Transport totals](../reference/fixtures/T409/verified-totals.json)
cover [69 distinct recordings](../reference/fixtures/T409/unique-ordinary.tsv)
with 31,809 live states, 690 checks, 387,534 entries and 546 markers.
Twenty observer runs agreed on 4,385 points and 72 births. The
capped readers did not require retries. Retain tail differences.

These results leave the [acceptance goals](../GOAL.md) open.
Unrestricted stock fields, service interoperability, ordinary
replay exchange, complete coverage and distribution clearance
remain unverified.
