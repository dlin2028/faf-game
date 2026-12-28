# Sim-62 · UAL0303 suspension

The advancing gun now waits through a one-tick loss of its
target. The first projectile appears at beat 97. This restores
110 states and two checks. Three projectile paths still differ.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-62 -LocalLauncher -Output 'out\Support Transfer'
.\build.ps1 -Edition sim-62 -LocalLauncher -Output 'out\Support Transfer' -Verify
node spec/inventory/check-generated.mjs --edition sim-62 'out/Support Transfer/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [three replacements](sim-62-changes.tsv)
after [sim-61](sim-61.md). The changes cover the level-zero
UAL0303 model, its walk and its fold.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,485,765 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-61 checker rejected
the new fold. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `b66163b671cd5725f249a8c33d558dbdda472012733d0ea90f430acca092c730` |
| Local | `92c5a4541a7c2aad58e695426144111d116b49c9a166df8ec23125acd9d29826` |
| Native | `5ae6b7444182fb5a22e04cb97eb2e5e5f33b58592630da6346117cb539dcfeef` |
| Independent | `627e5e481cc9c5144b4e0164fa738b172d1aefc521d4ef65fb70444e3d621803` |

The first two builds produced identical output ledgers. A space
check stopped the installation. Repeating the second build with
more room reproduced its ledger and completed the installation.

## Firing while walking

Use the [support transfer](../changes/2026-12-28-support-transfer.md)
and the two [UAL0303 attack recordings](../changes/2026-12-28-line-walkers.md).
Read through beat 220. Check the time at which the aiming
controller reports alignment separately from the weapon's
permission to fire. The firing signals can change within one
tick. An observer immediately before the task waits for the
next tick cannot resolve the order within that tick.

| Event | Reference | Sim-61 | Suspension pilot |
| --- | ---: | ---: | ---: |
| Starts moving | 11 | 11 | 11 |
| Selects target | 94 | 94 | 94 |
| Loses target | 95 | 95 | 95 |
| Reacquires | 96 | 96 | 96 |
| First aim alignment | 97 | 95 | 97 |
| First permission reading | 97 | 97 | 97 |
| First projectile | 97 | 95 | 97 |
| Stops moving | 109 | 109 | 109 |

Both reference observations and the candidate observation
reproduced their own ordinary live results. The motion query
detected movement. The Moving state flag stayed false on both.
One reference repeat delivered another shutdown view outside
the comparison window.

Changing the suspension alone reduced differing states from
126 to 16 and differing checks from three to one. Adding
four articulated supports kept that improvement. Only states
97 to 112 and check 100 still differ. The stationary case
keeps all 221 states, five checks and 2,946 ordered entries.

Of 2,976 reference entries on approach, agreement by position
within each beat rose from 2,065 to 2,957. All previous matches
hold. Comparing by key without requiring position gives 2,730
before and 2,957 now. The remaining 19 updates belong to the
first three projectiles. The first and last appear at 97 and
107 and overlap through their flights.

The [carrier ride](sim-55.md) reads the model, new walk and
fold. All 4,138 entries still match. On level ground the
minimum skin clearance sampled at keys and quarter intervals
is .01796 world units walking and .01820 folding. The two
falls keep the earlier root drive. Switching to the lower
detail model can still change the number of visible legs.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Both passes reproduce sim-61 on
the compared streams. Only final2 reads the model and walk.
No recording reads the new fold.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout. The second final3 produced one extra
copy of its last view after the cap.

The [transport and construction tests](sim-59.md#pickup-and-release)
retain 30 matches on 42 rides and both completed structures.
All eleven aiming and hold-fire controls and 53 of the 79
[combat recordings](sim-54.md#ordinary-replay-test) still agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-61. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,838 | 7,776 | 2,978 | 155 | 60 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 6,154 | 6,092 | 274 | 122 | 5 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
