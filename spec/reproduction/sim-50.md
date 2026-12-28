# Sim-50 · Seven mobile gun platforms

Eight of the [fifteen attack recordings](#attack-recordings) now
match throughout. The other seven still differ on 437 states.
This build is for private games.

## Install

```powershell
.\build.ps1 -Edition sim-50 -LocalLauncher -Output 'out\Formation Play'
.\build.ps1 -Edition sim-50 -LocalLauncher -Output 'out\Formation Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-50 'out/Formation Play/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` there. Keep prior
installations for their own recordings. The default is sim-32.

Apply [32 changes](sim-50-changes.tsv) after [sim-49](sim-49.md).
They replace seven models, six walks and 18 falls. The only
new file is the [XSL0304 deployment](../changes/2026-12-28-line-walkers.md#xsl0304-deployment).
Keep the UEL0303 walk from the pinned FAF package. The package
shrinks by 72,540 bytes.

Both [independent builds](editions.md) matched the ordinary build
on all 6,299 generated files (2,667,584,493 bytes). The independent
installation adds [191 runtime inputs](../reference/runtime-inputs.tsv).
The sim-50 checker accepted it before and after the sim-49 checker
rejected the first UAL0303 fall.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `effb7a73505d64b8eb9ff792a336dcdcfc2da2cff6898728fec52c05381b3d20` |
| Local | `378e991c347cae19457f3fbfdd1f95970ecd2b1664f1dd37e0ac0b5a1fd891a9` |
| Native | `7735d3ec8f68763047953820706e0f03763ceea6f8883f530aae82993bd7a351` |
| Independent | `b05f2d7ef361e910ca0f2d64335c3cc9e186a5758d1fd8f3267386181c40b7ad` |

## Attack recordings

Use the [same attack orders and field](../changes/2026-12-28-line-walkers.md#replay-test)
for the [fifteen native recordings](sim-50-recordings.tsv). Compare
states, scheduled checks, army views and ordered live entries from
beat 0 through 220. Exclude later rows. Match entries by beat,
lane and actor to distinguish changed digests from missing or
additional entries.

| Fifteen recordings | sim-49 | sim-50 |
| --- | ---: | ---: |
| Exact | 0 | 8 |
| Differing states of 3,315 | 1,688 | 437 |
| Differing views of 3,315 | 1,688 | 437 |
| Missed checks of 75 | 31 | 9 |
| Matching reference entries of 39,041 | 35,756 | 38,431 |
| Different digest for the same key | 2,470 | 513 |
| Missing keys | 815 | 97 |
| Extra keys | 884 | 101 |

All 35,756 prior matches survive. The revised controls restore
2,675 more. Six close attacks, the UEL0303 approach and URL0303
against the aircraft now match. The aircraft moves toward the
surface. Its layer at launch is unknown.

| Remaining case | First beat | Differing states | Missed checks |
| --- | ---: | ---: | ---: |
| XSL0304 close | 61 | 127 | 2 |
| XSL0304 approach | 97 | 115 | 3 |
| UAL0303 approach | 95 | 126 | 3 |
| URL0303 approach | 86 | 30 | 1 |
| XSL0202 approach | 111 | 23 | 0 |
| XEL0305 approach | 90 | 9 | 0 |
| XAL0305 approach | 58 | 7 | 0 |

Both XSL0304 attacks now start their volleys on the correct
beat. A [shallower firing stance](../changes/2026-12-28-line-walkers.md#firing-delay-under-elevation)
removed a six-beat lead at both ranges. Two projectile histories
per recording still differ. The reference observer recorded
shots without a hit in both cases. Across all fifteen cases the
observer saw no attacker moving at the instant it detected a
new projectile. These tests do not establish firing in motion.

The UAL0303 approach accounts for every missing and extra key.
The first shot still arrives at beat 95 instead of 97, despite
[closer agreement in barrel travel](../changes/2026-12-28-line-walkers.md#suspension-and-aim-tolerance).
Whole-cycle bounds leave the instantaneous pose uncertain.

The [18 revised falls](../changes/2026-12-28-line-walkers.md#fall-continuity)
start at their new roots and preserve the earlier independent
motion. T02 loaded eight. The other ten have presence evidence
only. The tests cover every encoded pose of each independent
walk on level ground. They leave interpolation, uneven terrain,
transport, upgrades and the appearance of transitions open.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Both passes retain 59,875 of 60,092
matching entries. The first three cases differ on 80, 42 and 95
entries starting at beats 14, 13 and 12. Each misses the check
at 50. Only final4 matches throughout. Extra rows after the cap
do not enter these counts.

All [23 earlier combat recordings](sim-45.md#combat-recordings)
still agree on 9,163 states and views, 204 checks and 107,406
live entries. All eleven aiming and hold-fire controls match.
The [eleven walking weapon cases](sim-47.md#projectile-recordings)
retain six exact matches, 219 differing states and three missed
checks. URL0107 still fires one beat late on approach.

The [support commander cases](sim-48.md#support-commander-recordings)
retain four exact matches, 81 differing states and one missed check.

All [six heavy walker results](sim-49.md#heavy-walker-recordings)
hold, with four exact, 87 differing states and two missed checks.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matches 228 of
229 recordings. Only `matrix-ai-techcheat` differs, on 152 states
from beat 399 and four checks from beat 400. None of the settings
cases read any of the 32 changed files.

Neither long replay read the changed files. Both first diverge
at beat 62 and miss the check at 100. Each stops at the same
point as sim-49. T07 reached the cap on sim-46.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 9,178 | 9,116 | 1,638 | 182 | 33 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,946 | 4,866 | 1,482 | 97 | 30 |

Neither the local runs nor the matching recordings establish
compatibility with a service peer.
