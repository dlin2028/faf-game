# Sim-98 · Targeting, carrier departure and water contact

This opt-in edition recovers all 50 failing live comparisons
in the [1,202-job suite](../reference/fixtures/T442/README.md).
It also recovers S50, S51, S48 and S30 in the long stock games.
A new six-seat recording on S24 first differs at state 15,022.
Keep the default at sim-32.

## Build and reproduce

```powershell
.\build.ps1 -Edition sim-98 -LocalLauncher -Output 'out\Contact Lab'
.\build.ps1 -Edition sim-98 -LocalLauncher -Output 'out\Contact Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-98 'out/Contact Lab/content' --exclude-root field --exclude-root maps
node --test tests/consumer-controls.test.mjs tests/sim-98-ledger.test.mjs tests/stock-activation-windows.test.mjs
```

Start with a fresh directory and the [pinned inputs](../reference/runtime-inputs.tsv).
Follow the [consumer specification](../changes/2026-12-29-consumer-controls.md)
for the [six models and nine actions](sim-98-changes.tsv). Keep
the signed rotation controls, preceding and current bodies and
parent order separate. Both encoders agree on 1,437 models and
335 actions, 135,412,788 bytes. Expand the 11,572,710-byte
[change file](../forms/editions.md#change-file) to 64,719,846
bytes and check all 719 records against [edition.json](../forms/sim-98/edition.json).

The historical installation contains 6,570 files and 3,490,336,166
bytes. The independent installation contains 6,556 files and
3,490,148,898 bytes. Both verify 6,365 generated files totaling
2,690,358,565 bytes. Local and native launch plans passed in
Windows PowerShell and PowerShell 7.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `9630f8df8f267a0be221d8406a5caf199bcfc36fb2ced64353683be78651995e` |
| Local | `22015c580ef6e6a2f8076147163791c8767b5eb719c7ead2cab62047aaadbd36` |
| Native | `c0ec4fd54a5c70fca7dfc43c16dee551c58ec3b1f2a160a94a0a50456d26b061` |
| Independent | `ff36f00137543f8af1a052eb917fb95aaf2cac99de2b20a836353ef161eed9bf` |

## Differential tests

The [paired trials](../reference/fixtures/T442/comparison.tsv)
match 545,982 states and views, 12,034 computed checks and
7,003,958 ordered entries. They recover 9,216 unequal states,
204 checks and 25,262 entries. All 1,202 match ordered observations.
Twenty also match through the full reader tail, down from 23.
Six stored reports remain missing. [Fresh recordings](../reference/fixtures/T443/README.md)
account for four more reports on a repeat without changing the
recording-specific verdicts.

Among 675 registered IDs the [coverage report](../reference/fixtures/T442/sim-98.json)
exercises 400 IDs. There are 1,650 matched operations, 100 blocked,
4,383 untested and 719 structural leads across 474 first differences.
[Transport checks](../reference/fixtures/T442/verified-totals.json)
cover 69 ordinary recordings with 31,809 states, 690 checks,
387,534 entries and 546 markers. Twenty separate probe runs agree
on 4,385 points and 72 projectile births.

## Ordinary readers

These are same-engine tests with private reference fields where
required. Each row counts the reference window. T414 extends two
prefixes from T411. Count neither prefix as a completed match.

| Set | Live alignment | States | Scheduled checks | Timed results matched |
| --- | ---: | ---: | ---: | ---: |
| [T246](../reference/fixtures/T246/sim-98.tsv) | 54/54 | 566,688 | 11,360 | 117/117 in 25 completed games |
| [T289](../reference/fixtures/T289/sim-98.tsv) | 54/54 | 659,136 | 13,210 | 277/277 |
| [T358](../reference/fixtures/T358/sim-98.tsv) | 5/5 | 58,892 | 1,179 | 16/16 |
| [T360](../reference/fixtures/T360/sim-98.tsv) | 6/6 | 121,528 | 2,433 | 30/30 |
| [T387](../reference/fixtures/T387/sim-98.tsv) | 6/6 | 99,380 | 1,991 | 32/32 |
| [T411](../reference/fixtures/T411/sim-98.tsv) | 5/5 | 117,662 | 2,356 | 19/19 and two prefixes |
| [T414](../reference/fixtures/T414/sim-98.tsv) | 2/2 | 76,016 | 1,522 | 12/12 |
| [T423](../reference/fixtures/T423/sim-98.tsv) | 6/6 | 135,384 | 2,710 | 31/31 |
| [T431](../reference/fixtures/T431/sim-98.tsv) | 7/7 | 145,012 | 2,906 | 35/35 |
| [T436](../reference/fixtures/T436/sim-98.tsv) | 7/7 | 159,240 | 3,189 | 36/36 |
| [T439](../reference/fixtures/T439/sim-98.tsv) | 5/6 | 121,528 | 2,433 | 24/30 |

T246 exhausts 29 recordings without confirming their terminal
outcomes. It matches the reference reader while retaining 11,248
historical verdict differences. The [S24 discrepancy](../changes/2026-12-30-activation-contact.md)
changes 3,194 states and 64 checks and loses a further 1,090
states and 22 checks. All six timed results differ. [T448](../reference/fixtures/T448/README.md)
detects the early removal on a small independent field. The
[Ferry beacon](../changes/2026-12-30-flight-controls.md) remains
absent from sim-98. Later diagnostic results do not change this
installation's score.

The 257 combat cases align over 74,584 states, 1,654 checks and
887,213 entries. The 229 short AI cases align over 18,113 states
and 578 checks. T03, T04 and T07 retain 17,795 scored states and
358 checks. Two passes over the four T114 recordings align on
488 live states, 16 checks and 120,184 ordered entries.

The [acceptance goals](../GOAL.md) still require standalone stock
fields, service play, original-client replay exchange, complete
coverage and distribution review. This edition does not establish
those results.

## Completed independent fields

The [54 independently authored fields](../reference/fixtures/T288/sim-98.tsv)
also matched 606,376 live states, 12,150 computed checks and
277 timed results. Of the 54 selected recordings, 46 satisfy
the source report condition. Four lack a report and four have
one extra. The comparison excludes the superseded A30 window.
