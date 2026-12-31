# T494 and T495 · Interrupted personal shields

Start from the [T494 work and hit schedule](../../../changes/2026-12-30-personal-shields.md)
and the [T305 comparison method](../T305/method.md). Use the five
base [actor definitions](shield-inputs.tsv) and pinned scfa-re reader
with the FAF 3840 simulation. Generate the ordinary and observed
retry and idle cases for UAL0001 as the pilot. The other four actors
form the second batch.

```powershell
node tools/differential/main.mjs plan --family personalShields --out C:/lab/personal
node --test tests/personal-shields.test.mjs
```

## Measurements

The [first observer](rejected-observer.tsv) stopped at tick 5. The
numeric position query on UAL0001 accepts 0 through 23. Passing the
extended attachment selector −1 failed. The accepted observers
query the shield entity's XYZ and orientation directly. All
[20 accepted identities](identity.tsv) use fresh recordings.
The [ten reference pairs](neutrality.tsv) agree through their
caps on live states, views, checks, ordered entries, shared markers,
registry and result rows.

All five retry schedules show partial progress from script tick 18,
an interruption at 100, zero progress by 101 and fresh progress at 132.
Compare the [work edges](edges.tsv) and [timings](timing.tsv) against
the idle actors before evaluating the [hits](hits.tsv).

| Actor | Shield created | First hit | Removed | Second hit |
| --- | ---: | ---: | ---: | ---: |
| UAL0001 | 1431 | 1500 | 1531 | 1560 |
| UEL0001 | 2232 | 2300 | 2331 | 2360 |
| UAL0301 | 1032 | 1100 | 1131 | 1160 |
| UEL0301 | 1417 | 1486 | 1517 | 1546 |
| XSL0301 | 1332 | 1400 | 1431 | 1460 |

The first retry hit cost 1,000 shield points and left hull health
unchanged in each case. Shield regeneration was first observed 12
ticks later. All ten idle hits and all five post-removal hits cost
1,000 hull points each, comparing the samples immediately around
each hit. The tests do not cover bubble interception, depletion,
adjacency, presets or moving shield emitters.

## Poses and intervention

The [world ranges](world.tsv) include both endpoints. The measured
shield appeared at the origin with identity WXYZ on its first sample
in each installation. Its remaining 492 samples had identity rotation
and half the actor's height above the owner. The shield uses the
special attachment. A separate numbered slot is used for effects.

The [loaded models](models.tsv) use 21 [measured local paths](shield-rest.tsv).
Compose scaled local XYZ WXYZ onto the parent in V2 order, starting
from the observed body. The [calculated world rotations](model.tsv)
predict all 68,380 measured numeric positions and forward vectors.
Forward does not establish roll.

The [sim-105 comparison](trials.tsv) matched all 33,164 live states
and views, 680 checks and 378,088 ordered entries across 20 trials.
Eighteen marker sequences matched. Of 134,768 markers, the only
3,188 unequal ones were numeric slot 7 of UAL0001 in both observed
schedules. The first difference was Y at tick 5.

The [one-model intervention](../../../changes/2026-12-31-back-upgrade.md)
changed only the 395,088-byte UAL0001 level-zero model to SHA-256
`370ba201135772ebcec818607573c7123cce2d379d4ab6c8ccf82ff915b37b99`.
The layer manifest digest was
`5c05ef4cc200a1155d9b7c0e346495adbd12f590d589e4b8d60a8e21880cdf1e`.
All four pilot comparisons then matched through the cap on live
streams and every marker. Neither arm matched through the reader
tails. The two armies remained unresolved. No live desync was
observed on these schedules.
