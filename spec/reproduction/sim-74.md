# Sim-74 · Weapons in motion

Thirteen more combat recordings match, bringing the total to
78 of 94. The four short recordings, the AI sweep and the
transport comparisons retain their earlier scores. Both longer
games still diverge. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-74 -LocalLauncher -Output 'out\Arc Lab'
.\build.ps1 -Edition sim-74 -LocalLauncher -Output 'out\Arc Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-74 'out/Arc Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [thirteen changes](sim-74-changes.tsv)
after [sim-73](sim-73.md). Replace only the thirteen walks.

Two [independent builds](editions.md) reproduced all 6,327 files
(2,669,267,161 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-73 checker rejected
the new UAL0001 walk. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `5372feb5e378103e12e6e487f38086ad572c77fc2f6959561f889f2666ec7b4e` |
| Local | `5b6aa16db04535f13971f51b062cc33d7b7cc49e10553ac93e77f83bcb205a18` |
| Native | `690aa4673f158b20b12d0fe946217d990c70bf855fb48ab92c8b09e21d3089cf` |
| Independent | `2439bd0d0aa79f7a51de2db357c1948b198b7eb4696b05661c685c26d078ce53` |

## Moving weapons

Apply the [measured contributions](../changes/2026-12-28-mobile-aim.md)
to five light units and eight commanders. Keep one copy of each
shared control. The generator adds missing active controls and
leaves inherited exits unbound. It preserves the earlier pod and
beam branches. All thirteen detail-zero models stay unchanged.
The [tests](../../tests/mobile-aim.test.mjs) compare both writers,
all signed samples and rest frames, inherited controls, and the
rejection of altered outlets and ancestors.

The measured aim paths recover shots even after the walk ends.
All 23 targeted recordings match. The thirteen recoveries cover
2,873 states and 65 scheduled checks. Of those, 213 states and
one check previously differed.

| Approach set | First differences on sim-73, by recording | Exact before | Exact now |
| --- | --- | ---: | ---: |
| Light | lightwalk 68, pairwalk 61, pulsewalk 67, scoutwalk 57, twinwalk 65 | 6/11 | 11/11 |
| Support | arcwalk 110, azurewalk 83, coilwalk 105, podwalk 105 | 4/8 | 8/8 |
| Command | carbon 118, indigo 125, ivory 121, metal 121 | 0/4 | 4/4 |

Some independent foot geometry intersects the ground during a
step. Sampling at eighths of an interval found minimum Y near
−.0513 on UAL0106 and −.0004 on XSL0301. Check visual clearance
separately from the measured attachment transforms.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2 without observers. The four recordings
read three, three, four and three changed actions respectively.
All 60,092 entries, 244 states, 244 views and eight scheduled
checks per pass match through beat 60. All 5,334 registration
rows match on every launch. Visits 1, 3 and 8 have two extra
shutdown packets apiece repeating the final frozen view.

An earlier series stopped on visit 4. The final4 reader
delivered 73 of 74 expected views. All common rows agreed,
including 15,278 entries, 73 states, two scheduled checks and
all registrations. Repeating the full series passed with the
same checks.

The remaining 71 combat recordings keep their scores. All
[transport and construction comparisons](sim-59.md#pickup-and-release)
retain 31 of 42 rides and both structures. All 11 aiming and
hold-fire controls, both light-walker controls and all nine
[Shoal checks](sim-71.md#waterline) match.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. Of those,
218 recordings read at least one of the four primary commander
walks.

Each longer game read the UEL0001, URL0001, UEL0106, URL0106
and URL0107 walks. Each launch matched all 5,334 registrations.
Temporary overrides on sim-73 isolate each light-weapon fix.
The installed edition reproduces the combined trial.

| Configuration | T03 first state | First check | T07 first state | First check |
| --- | ---: | ---: | ---: | ---: |
| Sim-73 | 2,499 | 2,500 | 1,958 | 2,000 |
| Only UEL0106 | 2,499 | 2,500 | 1,958 | 2,900 |
| Only URL0106 | 3,356 | 3,450 | 1,994 | 2,000 |
| Both | 3,356 | 3,450 | 2,683 | 2,900 |
| Sim-74 | 3,356 | 3,450 | 3,278 | 3,300 |

| Recording | Reference states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 10,816 | 4,172 | 2,866 | 83 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 6,428 | 3,006 | 0 | 60 | 0 |

T03 reported game end at beat 7,947 and delivered 7,950 states,
632 fewer than sim-73. T07 delivered 6,445 states, including 17
past the reference window. It did not report the expected game
end at 6,427. Its first unequal entry is a beam. T03 first
differs on an aircraft shot.

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
