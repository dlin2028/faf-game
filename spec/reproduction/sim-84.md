# Sim-84 · Aircraft fire and mobile artillery

The 26 new recordings recover 2,607 differing state samples
and 55 scheduled checks. Both full games still match.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-84 -LocalLauncher -Output 'out\Flight Lab'
.\build.ps1 -Edition sim-84 -LocalLauncher -Output 'out\Flight Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-84 'out/Flight Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [26 changes](sim-84-changes.tsv)
after [sim-83](sim-83.md). Replace 23 detail-zero models.
Add UEL0111 AOpen01, UEL0304 AActivate and XSL0111 AReload.

Two [independent builds](editions.md) reproduced all 6,346 files
(2,670,485,977 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-83 checker rejected
the changed DAA0206 model. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `62356d7795828445e58a3968878cbf0ee068a01e55ceb94aca92843d7b7f2483` |
| Local | `8a066bc24eba6110fd11c1314d434a1429434d640ed5738896c7af461a05ee47` |
| Native | `1d396fb1cb29a3521bbd337cfea5072934fa1a7f1488e215145dc9bfc8ab239a` |
| Independent | `4e4e0082639b3b4d610f0106de284857da4ffc05758960ab7f1b631c0a3b5387` |

## Aircraft and mobile weapons

Follow the [firing specification](../changes/2026-12-28-aircraft-and-artillery.md).
Use the same reader and command streams with each edition.
All four groups lost states on sim-83. The earliest loss was
at beat 9 for UEL0111 and UEL0304. The three admitted actions
drive the actual launch controls. XSA0104 retains all
28 transport sockets while the center gun uses its own parent.
The native aim, recoil and projectile code is unchanged.

| Recording group | Sim-83 differing states | Differing checks | Sim-84 differing states and checks | Launches |
| --- | ---: | ---: | ---: | ---: |
| [Mobile weapons](../reference/fixtures/T237/method.md) | 1,148 | 23 | 0 | 26 |
| [Bombers](../reference/fixtures/T238/method.md) | 445 | 10 | 0 | 68 |
| [Fighters and gunships](../reference/fixtures/T239/method.md) | 524 | 11 | 0 | 174 |
| [Dual guns and transport](../reference/fixtures/T240/method.md) | 490 | 11 | 0 | 219 |

The numerical test recomposes all 487 origins and signed
forward vectors. Of the birth rotations, 357 agree with the
socket prediction. On 24 calls the next observed velocity
differs from the change in position. Keep the direct readings
and the three marked diagnostic observations outside the live
comparison.

Run the [roster audit](../v2/weapons.mjs) against the installed
content directory. The 49 recovered paths bring the count to
666 of 701 confirmed named paths. The remaining 35 differences
on 29 models include one binding, four parent chains and 30
local transforms. Six shared absences remain absent. Two of
ten numeric paths still differ. The historical 129 weapon
signatures agree. The newer 1,177 launch records cover 135
distinct selectors. All 170 beam impacts use matching paths.
The combined tables leave 508 confirmed named selectors
without a recorded launch or beam impact in this comparison.

Separately, 23 of the next 29 contacts diverge. The earliest
differences are at beat 10. Three of four interceptor contacts
agree already. The XES0205 target tracker made no projectile
request. These are follow-up observations.

Both installers retry short Windows sharing errors during the
final rename, with at most 1,880 ms of backoff. The publication
tests cover a competing destination, a persistent lock and an
unrelated error.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read all 23 changed models. All 5,334
registrations and required shutdown views agreed. No extra
shutdown views were recorded.

Repeat the [sim-83 comparison](sim-83.md#ordinary-replay-test)
over the same windows. The following 227 recordings match
67,737 state and view samples each, 1,494 scheduled checks and
784,243 ordered entries. All eleven aiming and hold-fire
controls also agree.

| Recordings | Exact | States and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Combat | 94 | 26,854 | 599 | 328,369 |
| Transport | 42 | 17,682 | 378 | 152,675 |
| Construction | 2 | 842 | 18 | 9,300 |
| Launch | 4 | 1,084 | 24 | 8,555 |
| Experimental builds | 4 | 1,284 | 28 | 12,424 |
| Prop groups | 3 | 463 | 11 | 4,485 |
| Structure upgrades | 6 | 6,276 | 129 | 104,546 |
| Tactical launch | 4 | 1,084 | 24 | 8,499 |
| Stationary guns | 3 | 663 | 15 | 7,241 |
| Moving fire | 3 | 663 | 15 | 7,668 |
| Aircraft | 8 | 1,768 | 40 | 20,006 |
| Surface and air contacts | 7 | 1,017 | 23 | 11,067 |
| Seraphim guns | 2 | 442 | 10 | 5,119 |
| Alternating air defense | 1 | 221 | 5 | 1,964 |
| Aircraft guns | 3 | 333 | 9 | 6,847 |
| Beam and missile defense | 6 | 1,326 | 30 | 20,027 |
| Mobile guns and pointer | 5 | 805 | 20 | 8,896 |
| Naval launches | 3 | 493 | 11 | 7,086 |
| Western contact | 1 | 221 | 5 | 4,419 |
| Mobile batteries | 6 | 1,626 | 36 | 21,588 |
| Bomb releases | 4 | 644 | 16 | 9,463 |
| Fighter sorties | 10 | 1,280 | 30 | 14,442 |
| Gunships and transport | 6 | 666 | 18 | 9,557 |

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. No
recording in that sweep read a changed model. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. T03 read UEA0203 and UEL0111.
T07 read no changed file. Each reader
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
