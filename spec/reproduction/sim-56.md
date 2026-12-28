# Sim-56 · Moving passengers

Fourteen more unit updates agree across ten rides. All ten
recordings still differ on passenger positions during transport.
The 217 differences in the ordinary replay test remain.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-56 -LocalLauncher -Output 'out\Moving Cargo'
.\build.ps1 -Edition sim-56 -LocalLauncher -Output 'out\Moving Cargo' -Verify
node spec/inventory/check-generated.mjs --edition sim-56 'out/Moving Cargo/content' --exclude-root field --exclude-root maps
```

Pick a new directory. Launch `Maps.cmd` after verification.
Keep older installations with their recordings. The default
remains sim-32. Apply the
[24 changes](sim-56-changes.tsv) after [sim-55](sim-55.md).
The seven model replacements place passenger sockets on
existing frames. The seventeen additions supply ten folds
and seven separate release actions.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,321,121 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent check. The sim-55 checker rejected the
additional DRL0204 fold. The generated files agreed with the
ordinary installation. Both supported shells passed the native
and local launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `3d7fd666b7199ace2b62901c740dbdf7a0557722fbf11d509179c911d6554071` |
| Local | `8ba179a1fc2a85c0dd8eac3b5b9c9e705bd26f07be2e4b4fbce6466632bed831` |
| Native | `71ce32d93c41473f83537996724eba0838dfec0526586e899859811d505c6c51` |
| Independent | `69791bee70720dfff81fc10abb646559e2641f9e8063e57ede7e262971a59a8a` |

## Pickup and release

Use the [orders and control paths](../changes/2026-12-28-moving-passengers.md)
and [recording identities](sim-56-recordings.tsv). Count the
[ordered entries](sim-50.md#attack-recordings), states, views
and scheduled checks through beat 420. Each recording has 421
states, 421 views and nine checks. All ten passengers were
picked up once, rode the carrier and arrived alive on Land.
Enabling the transfer observer preserved all four streams.

### Release timing

The passenger unit entry changes during release. In sim-55 it
changed late on eight of the ten rides. The passenger socket
and its moving parents affect the time of that transition.
Replacing the seven models alone left five differing unit updates.
Adding the ten folds and seven separate releases reduced that
to three. All three transitions were now one beat early.

The first implementation let boarding and release use different
carrying heights. Both actions describe the same carried unit.
Using a [common height](../changes/2026-12-28-moving-passengers.md#independent-movement)
within both measured ranges brought every unit update into agreement.
The other releases retained their matches.

| Unit | Sim-55 | Separate heights | Common height | Reference |
| --- | ---: | ---: | ---: | ---: |
| DRL0204 | 274 | 272 | 273 | 273 |
| UAL0001 | 259 | 256 | 257 | 257 |
| UEL0001 | 259 | 256 | 257 | 257 |

The table gives the beat of the unit update. No replay beats
or phase samples control the new actions. All 14 recovered entries
were previously different. No matching entry was lost.

### Remaining differences

Of 36,606 ordered entries, 32,029 agree. Each passenger still
differs on 381 entity entries from beat 40. UEL0303 has 381
more differences on a second entity. URL0001 has 386 on a
second entity from beat 35. In both builds 3,815 of 4,210
states and views differ, and 80 of 90 checks differ.

### Ground clearance

The first knee design swung four types of lower legs forward
with the upper legs. The new bend uses the same vertical plane
for both links and turns them in opposite directions. It also
increases the bend when a tilting pelvis lowers either hip.
The [model checks](../../tests/moving-passengers.test.mjs)
cover 1,957 poses across 17 actions including the midpoints
between keys. Every visible surface stays above level ground.
The terminal links stay level relative to the unit at the keys.

## Ordinary replay test

Both [T114](../reference/fixtures/T114/method.md) passes read
the seven revised models across the four fields. None loaded
a new passenger action. Use playback order 1, 1, 2, 4, 3, 3, 4, 2.
Both passes retained 59,875 of 60,092 entries. The first
three recordings differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
through the cap.

Both [first passenger tests](sim-54.md#single-passenger-recordings)
and ten of the [next twelve](sim-55.md#pickup-and-release) still
match. The eleven aiming and hold-fire checks agree. The
[combat groups](sim-54.md#ordinary-replay-test) retain all 53
exact recordings out of 79. No group changed its counts of
differing states or checks.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.
Every recording used at least one revised commander model.
None read a passenger fold or release.

Both longer recordings first differ at 62, miss check 100 and
stop early at the same point as sim-55. Each used UEL0001
and URL0001. Neither read a new action.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,558 | 8,496 | 2,258 | 170 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
