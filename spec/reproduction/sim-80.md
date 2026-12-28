# Sim-80 · Six structure upgrades agree

The installed package recovered all 884 unequal states and
22 failed checks on the six upgrade recordings. T03 and T07
still agree through game end. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-80 -LocalLauncher -Output 'out\Upgrade Lab'
.\build.ps1 -Edition sim-80 -LocalLauncher -Output 'out\Upgrade Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-80 'out/Upgrade Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [12 changes](sim-80-changes.tsv)
after [sim-79](sim-79.md). Replace seven detail-zero models
and add five actions.

Two [independent builds](editions.md) reproduced all 6,339 files
(2,670,159,893 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-79 checker rejected
the additional URB4202 opening. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `959fb33e3cbfe28eb5ac8d1f99b78b9e469894b2ea8b1c072134f34765bf8a7c` |
| Local | `a082c8c0f376ec6abdefb3b431793fc84ebd13c0b32945126a41e0829320a06a` |
| Native | `eea61a2cb89b9298b234968da9f718b6b8711cc1a8f5fc2689833d1e2486cd37` |
| Independent | `6efe7a075691362e3e10348fe74dd9b930f9dd6c863157ab8089574f85d988ff` |

## Construction and targeting

Follow the [structure upgrade rules](../changes/2026-12-28-structure-upgrades.md).
XEB0104 lacked the upgrade driving B01 under its pod. The
five shield models used different local frames for Shaft.
The four source shields also lacked the contribution over
their existing rotor during construction. The terminal shield
uses only its confirmed static target path.

Replay [T221](../reference/fixtures/T221/method.md) without a
diagnostic hook. The first difference on sim-79 was beat 11
in the interrupted URB4202 case. On sim-80 all 6,276 states,
6,276 views, 129 checks and 104,546 ordered entries match.
The prior 851 differing entry beats are gone. Each run read
the source model, successor model and required action.

The [weapon survey](../reference/fixtures/T223/method.md)
compares 701 bound named paths. All 175 generated model hashes
agree with sim-79 in this set. The 171 remaining structural
differences include 41 paths seen in T16. A separate tactical
launcher trial on this installation found 865 differing states
and 19 failed checks across four cases. XSB2108 first differs
at beat 33. These failures remain open in this edition.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both complete passes match all 60,092 ordered entries,
244 states, 244 views and eight checks through beat 60.
The first recording read both changed engineering towers and
the third read all five shield models. All 5,334 registrations
and required shutdown views agreed. Two readers delivered five
additional shutdown views each. One earlier final2 repeat
stopped after 73 views. All its live results agreed, but the
missing shutdown view excluded it from the accepted run.
Repeat the full sequence if this occurs.

Repeat the [sim-79 comparison](sim-79.md#ordinary-replay-test)
over the same windows. The following counts exclude shutdown
padding. All eleven aiming and hold-fire controls also agree.

| Recordings | Exact | States and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Combat | 94 | 26,854 | 599 | 328,369 |
| Transport | 42 | 17,682 | 378 | 152,675 |
| Construction | 2 | 842 | 18 | 9,300 |
| Launch | 4 | 1,084 | 24 | 8,555 |
| Experimental builds | 4 | 1,284 | 28 | 12,424 |
| Prop groups | 3 | 463 | 11 | 4,485 |
| Structure upgrades | 6 | 6,276 | 129 | 104,546 |

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. No
recording in that sweep read a changed model. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. Neither read a changed file. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

The [54 stock starts](sim-79.md#split-and-reclaim) were tested
on sim-79. The independent fields still differ from those stock
layouts. Full standalone stock
maps, ordinary FAF lobby hosting and joining, and exchanging
unmodified replays with ordinary clients remain open.
