# Sim-90 · Movement, transport release and sinking

This installed edition plays 48 of 54 fresh stock recordings and
54 of 54 fresh independent-field recordings through the last
observed state. The stock comparison still mounts each original
field privately. Six stock games diverge. Keep the installations
separate when repeating prior experiments.

## Install

```powershell
.\build.ps1 -Edition sim-90 -LocalLauncher -Output 'out\Movement Lab'
.\build.ps1 -Edition sim-90 -LocalLauncher -Output 'out\Movement Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-90 'out/Movement Lab/content' --exclude-root field --exclude-root maps
```

Start with an empty directory. Use `Maps.cmd` after verification.
The default stays sim-32. Apply the [112 changes](sim-90-changes.tsv)
after [sim-89](sim-89.md). Replace 46 models and 66 actions with
the same paths and dependencies.

Two [independent assemblies](editions.md) agree on 6,355 generated
files and 2,675,696,513 bytes. Adding the [191 runtime files](../reference/runtime-inputs.tsv)
gives 6,546 files and 3,475,486,846 bytes. The ordinary kit has
6,560 files and 3,475,674,114 bytes with the same generated content.
The preceding checker rejects DAA0206. Both supported shells verified
the local and native launcher profiles.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1` |
| Local | `faa6cef668d893971815336a1fd9abae311b3e64633f7f55d175707aa027cfdf` |
| Native | `8bb90a3340b2980c31ea72921bbed620f3b38197361342a1c0053c471598b2a0` |
| Independent | `6b5ad64b137c526eab40f841a88eaf5e8b48a5ff53a6b39df95853e0db9f9884` |

## Stock fields

Repeat [T289](../reference/fixtures/T289/method.md) on the same
54 native recordings. The original writer produced 659,136 live
states, 13,210 computed checks and 277 army outcomes. Only 47 source
recordings have complete, exact stored report coverage.

| Observed result | [Sim-89](../reference/fixtures/T289/sim-89.tsv) | [Sim-90](../reference/fixtures/T289/sim-90.tsv) |
| --- | ---: | ---: |
| Full playback matches | 8 | 48 |
| Unequal live states | 388,542 | 38,389 |
| Missing live states | 29,208 | 758 |
| Unequal scheduled checks | 7,780 | 768 |
| Missing scheduled checks | 584 | 15 |

First differing states are S52 at 5,155, S50 at 14,145, S09 at
16,076, S29 at 18,275, S11 at 19,611 and S30 at 22,885. S50
ends early. Across the whole set 238 of 277 army results agree at
the recorded beat. Keep the failures and shorter suffixes in scope.

## Independent fields

The [fresh T288 games](../reference/fixtures/T288/method.md)
finish naturally in all 54 cases with the longer A30. Playback
agrees on 606,376 live states, 12,150 computed checks, 277 army
events, terminal beats and reader tails. Strict report admission
applies to 46 original recordings.

All 54 [T246 recordings](../reference/fixtures/T246/sim-90.tsv)
retain agreement across 566,688 live states, 11,360 checks, tails
and 117 observed outcomes. Twenty-five finish. The other 29 run
out of input. Both readers retain 11,246 historical check report
mismatches against those older writers. Do not count those as
successful writer exchange.

## Mechanism checks

The [movement requirements](../changes/2026-12-29-movement-release.md)
describe the controls consulted during walking, release, weapon
creation and sinking. A held action can keep changing a rider's
firing position. A selected height can change the effect branch
and the number of random draws. Preserve the generated geometry
and use the screened, signed local controls at the measured slots.

* T297 now matches 59 of 59 ordinary transport runs, up from 41.
  Compare 27,199 live states and views, 590 checks, 330,705 entries
  and 468 markers. The nine additional observer runs match 4,149
  states and views, 90 checks, 40,743 entries and 54 markers.
  After the cap, view or entry tails differ in 44 ordinary runs
  and seven observer runs. Check both URA0107 actions against
  [their generated file identities](../v2/attachments/mixed-90.tsv).
  Groups 195 and 196 each have 22 matching and 14 absent routes.
* The [roster audit](../v2/attachments/README.md) finds 5,839
  exact numeric paths of 7,212, up from 5,776. The other 1,373
  include 1,165 local changes, 170 parent changes and 38 unavailable
  paths. They group under 620 first differences. T246 loaded 56
  affected models associated with 82 groups. All 273 observed
  actions are present. Among 13,012 channel comparisons, 5,676
  match, 2,940 are absent on both sides, 16 are unobserved,
  3,327 are missing, 1,032 differ and 21 are extra. These are
  structural findings. They cannot establish desyncs.
* The 257 replay regressions agree across 74,584 states and views,
  1,654 checks and 887,213 ordered entries. The 229 T04 games all
  read changed files and match all 18,113 states and 578 checks.
  T03 and T07 agree through game ends 10,815 and 6,427, with 217
  and 129 checks and all 5,334 registrations. Both have two extra
  reader states after game end. Retain 45 and 107 warnings.
* Both orders of the ordinary T114 quartet agree through beat 60.
  Each pass compares 244 states and views, eight checks and 60,092
  ordered entries. Together the runs read 53 changed paths. A first
  setup with a stale load list stopped before scoring and is
  excluded. The [paired scenarios](../reference/fixtures/T329/method.md)
  exercise additional operations with separate observer controls.

These results measure local playback. The original stock fields,
unmodified remote lobby peer, two-way replay exchange and remaining
[acceptance requirements](../GOAL.md#acceptance-criteria) need
independent verification.
