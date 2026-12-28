# Sim-85 · Fixed defenses, artillery and torpedoes

Of 30 new recordings, 24 now agree and six continue to match.
The first recovery is at beat 9 during URL0401
deployment. No live state, ordered view entry or scheduled
check differs through any of the 30 caps. Use this edition
for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-85 -LocalLauncher -Output 'out\Gunnery Lab'
.\build.ps1 -Edition sim-85 -LocalLauncher -Output 'out\Gunnery Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-85 'out/Gunnery Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [34 changes](sim-85-changes.tsv)
after [sim-84](sim-84.md). Replace 27 detail-zero models
and six actions. Add URL0401 AOpen.

Two [independent builds](editions.md) reproduced all 6,347 files
(2,670,599,533 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-84 checker rejected
the changed UAA0204 model. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `8cd9ec00f9098ddae7c0c20da9c5f4091351761d312af78a3257a71b10bb9561` |
| Local | `cf2930ce359cf6cfbb54c3404c5c45e68068eb0442a3339ae38c1bf926aee138` |
| Native | `bc8faa014baf34317baab4166e88464bfb1e59ffcde720cbc49cc804dbf7c877` |
| Independent | `09464bc69082aeaf2c790fb0a02f8cd281b3bd9f5a9a41de19feda7857c41906` |

## Launches and other requests

Use the [control specification](../changes/2026-12-28-defenses-and-artillery.md)
and the [measured launches](../reference/fixtures/T241/method.md).
The pilot first restored 22 of the 24 divergent recordings.
UAB2204 and UAL0205 still failed before the firing call.
Both use charge selectors distinct from their launch point.
Restoring those lookups let both weapons fire from WepFocus.
The generated visual motion of their charge controls is independent.

| Test | Previously different | Contact | States restored | Checks restored | Launches |
| --- | ---: | --- | ---: | ---: | ---: |
| [T241](../reference/fixtures/T241/method.md) | 9 | Fixed guns | 1,794 | 32 | 265 |
| [T242](../reference/fixtures/T242/method.md) | 9 | Mobile guns | 614 | 14 | 122 |
| [T243](../reference/fixtures/T243/method.md) | 2 | Strategic missiles | 124 | 3 | 5 |
| [T244](../reference/fixtures/T244/method.md) | 3 | Naval combat | 263 | 6 | 59 |
| [T245](../reference/fixtures/T245/method.md) | 1 | Artillery deployment | 312 | 5 | 20 |
| Total | 24 | | 3,107 | 60 | 471 |

All 471 measured origins and signed forward vectors agree
with the generated controls. Each projectile starts at the
measured origin with zero velocity. On the next observation
velocity equals binary32 displacement. The projectile's
own rotation matches the predicted muzzle rotation on 304
launches. The other 167 include every URL0401 shot.
The pitch controller at 8 gates the first of those shots.
It reaches its limit two ticks before the shot from slot 28.

The [roster audit](../v2/evidence.md) now matches 699 of 701
confirmed named paths and nine of ten numeric paths. Signed
zero accounts for two corrections without an observed numeric
effect. The two remaining named differences are URL0306 and
XES0205. Neither had a demonstrated launch
on the selector. The remaining numeric difference, XAB1401,
uses an entity offset for its observed death event. None of
the 1,648 launches, 170 beam impacts or 129 projectile query
signatures in the audit has a remaining path difference.
There are 472 named paths without a firing observation.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read all 27 changed models and five actions.
All 5,334 registrations and required shutdown views agreed.
The eight runs produced six additional shutdown views, two
in one final1 run, one in final2 and three in final3.

Repeat the [sim-84 comparison](sim-84.md#ordinary-replay-test)
over the same windows. The following 257 recordings match
74,584 state and view samples each, 1,654 scheduled checks and
887,213 ordered entries. All eleven aiming and hold-fire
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
| Fixed defenses | 9 | 2,649 | 60 | 58,789 |
| Mobile guns | 9 | 1,159 | 31 | 13,346 |
| Strategic defense and strike | 5 | 1,805 | 40 | 12,990 |
| Torpedoes and tracking | 6 | 913 | 22 | 11,907 |
| Artillery deployment | 1 | 321 | 7 | 5,938 |

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. No
recording in that sweep read a changed model. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. Neither read a changed file.
Each reader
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
