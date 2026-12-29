# Sim-91 · Held actions and waterline decisions

Sim-91 matches all 54 [stock recordings](../reference/fixtures/T289/sim-91.tsv)
in the local reader comparison. Each trial mounts the matching stock field
privately. Six of those games failed on sim-90. All six still fail to load
without a stock field provider.

## Install

```powershell
.\build.ps1 -Edition sim-91 -LocalLauncher -Output 'out\Held Lab'
.\build.ps1 -Edition sim-91 -LocalLauncher -Output 'out\Held Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-91 'out/Held Lab/content' --exclude-root field --exclude-root maps
```

Start in an empty directory. The default edition stays sim-32.
Apply the [170 replacements](sim-91-changes.tsv) after [sim-90](sim-90.md).
Keep the same file paths, 101 changed models and 69 changed actions.
The [requirements](../changes/2026-12-29-held-actions.md) cover held
controls, actual reads, previous poses, aim and ordered effects.

Two [independent assemblies](editions.md) reproduced 6,355 generated
files and 2,677,949,669 bytes. The 191 [runtime files](../reference/runtime-inputs.tsv)
bring this to 6,546 files and 3,477,740,002 bytes. The historical kit has
6,560 files and 3,477,927,270 bytes. Both supported shells verified the
local and native launcher profiles. The sim-90 checker rejects the changed
DEL0204 death action.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e` |
| Local | `d34399ccc832dd5ee17d51ead16325c6a491f8c2ac1a624bd05ab3abd33a6bcd` |
| Native | `f7a60ed4c115b5b4af842a88cc3d04d0af7b91502cd3a3269b0357c124e27b90` |
| Independent | `aab521b4a4c97f55e854e554d8b20d8c08d244a7a907e43b7fbb22e938f00b5f` |

## AI games

Use the pinned tools, ordered mounts and intact recordings in
[T289](../reference/fixtures/T289/method.md). The 54 reader comparisons
agree on 659,136 live states, 13,210 scheduled checks, all observed
reader tails and 277 timed army results. At the source, 47 recordings
have complete matching stored reports. Preserve the other seven as a
separate coverage gap.

| Case | First state on [sim-90](../reference/fixtures/T289/sim-90.tsv) | First scheduled difference | Sim-91 | Examples of measured controls |
| --- | ---: | ---: | --- | --- |
| S09 | 16,076 | 18,350 | Exact | UEL0401 held activation and aim |
| S11 | 19,611 | 19,650 | Exact | XES0102 effect height |
| S29 | 18,275 | 18,300 | Exact | XSL0202 launch and URS0302 sinking |
| S30 | 22,885 | 22,900 | Exact | XSA0302 water entry |
| S50 | 14,145 | 14,150 | Exact | URB3202 target point |
| S52 | 5,155 | 5,200 | Exact | UEL0106 fold and death, UAS0102 waterline |

Later differences can outlast the first correction. In S29 the
[T341 paired run](../reference/fixtures/T341/method.md) isolated
an additional sinking action at 25,119. Restoring the measured active
channels placed the wreck at 25,264, 96 beats earlier than the prior
diagnostic run. Keep the floor and attachment controls in the test.

* The 54 [fresh independent-field games](../reference/fixtures/T288/sim-91.tsv)
  agree through natural ends on 606,376 states, 12,150 checks, 277 timed
  outcomes and the measured tails. Strict source coverage applies to 46.
* The 54 [older independent recordings](../reference/fixtures/T246/sim-91.tsv)
  agree between readers across 566,688 live states, 11,360 checks,
  tails and 117 timed outcomes. Twenty-five finish and 29 exhaust input.
  Historical writer reports still disagree. The verdict count increased
  from 11,246 to 11,247 at A32. Both runs printed the same 11,248 ordered
  mismatch lines and reported 11,246 in their run summaries. A32 has
  207 printed lines and 206 summary reports. Its 10,402 state and 209
  check rows agree byte for byte. Retain the verdict discrepancy.

## Mechanism checks

Repeat the [paired procedure](../../tools/differential/README.md)
with the manifest above. [Per-trial comparisons](../reference/fixtures/T348/campaign.tsv)
cover the same 82 ordinary and probe pairs through T348. One is a real
firing failure at completed state 28 in both variants on sim-90. The
[T345 read](../reference/fixtures/T345/method.md) isolated the held
weapon chain. All 2,284 births agree on sim-91, including the 102 that
previously differed. The four remaining probe differences are contacts
or attachment observations.

| Test | Sim-90 | Sim-91 |
| --- | ---: | ---: |
| Live matches | 162/164 | 164/164 |
| Ordered event matches | 133/164 | 160/164 |
| Unequal state rows | 240 | 0 |
| Unequal scheduled checks | 4 | 0 |
| Unequal ordered entries | 1,634 | 0 |
| Strict comparisons including tails | 7/164 | 8/164 |

[T354](../reference/fixtures/T354/method.md) adds 24 travel pairs
and [T357](../reference/fixtures/T357/observations.md) adds two
enhancement pairs. The [combined report](../reference/fixtures/T357/sim-91.json)
counts 216 live matches and 203 ordered event matches. See the
[coverage and limits](../reference/fixtures/T357/campaign.md) for the
remaining 13 probe differences and post-cap discrepancies.

* T114 in both orders matches 488 states and views, 16 checks,
  120,184 entries and 42,672 registrations. The trials read 129
  changed paths. An initial check with a stale read list stopped
  before scoring. Derive expected paths from both closed sim-90
  traces and the actual delta.
* T03 and T07 match through 10,815 and 6,427, with 217 and 129 checks,
  all 5,334 registrations each and two further reader states. Retain
  the 45 and 107 warnings. The 229 T04 cases all load changed paths
  and match 18,113 states and 578 checks.
* The 257 combat regressions agree across 74,584 states and views,
  1,654 checks and 887,213 ordered entries.
* All 59 ordinary T297 landing cases agree through the live horizon,
  including 27,199 states and views, 590 checks, 330,705 entries and
  468 markers. Nine additional observer cases agree on 4,149 states
  and views, 90 checks, 40,743 entries and 54 markers. Extra post-cap
  views or entries occur in 43 and six cases respectively.

## Standalone limits

[T350](../reference/fixtures/T350/findings.md) matched Relay Plain
on 6,428 live states, 129 checks and 129 reports. Both sides logged
63 AI faults. All six former stock failures aborted before beat zero
without private map mounts. One unnamed physical open per case still
lacks attribution. [T353](../reference/fixtures/T353/findings.md)
found none of 216 required stock files, and verified all 244 files
for the 61 independent fields under their own IDs.

The private field tests do not supply standalone stock data. The
existing service, unmodified remote client, both replay directions
and distribution review remain open under [GOAL.md](../GOAL.md).
