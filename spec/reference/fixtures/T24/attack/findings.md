# T24 carrier combat

The generated control 4 matched the reference on every sampled public carrier and factory field. Proposal 3 left the factory at 16,000 HP through tick 360 in every target case. The carrier reported an attack on all three profiles. Both generated profiles still differed in state at beat 5 and in the native check at 50.

## Setup

Seven T11-style fields used the independent Relay Plain, T01 defaults and two local human seats, both faction 1. The seed was 4165. Each private no-listener server ran at speed 10 through beat 360. At tick 5 army 1 created UAA0310 at (128,16,128), yaw 0. After its ascent, the target cases created a stationary army 2 UEB0301 at Y 16 and yaw 0 on tick 220. The table gives the planned X and Z. The no-target control had no attack state, command, or horizontal displacement. No test altered fire state, movement, build status, invulnerability, damage or range.

| Autonomous case | X | Z | First HP loss | First zero HP | First removed |
| --- | ---: | ---: | ---: | ---: | ---: |
| center | 128 | 128 | 226 | 272 | 286 |
| ahead | 128 | 134 | 225 | 271 | 291 |
| west | 119 | 128 | 234 | 282 | 299 |

The table reports reference and control 4 together. In each targeted run all providers first showed a queued command and the attacking flag on tick 222. The carrier first moved horizontally at tick 223. HP sampling reports the first tick at which the observer saw a decrease. An additional view entry first differed for proposal 3 one beat earlier in each case.

## Explicit orders

Each placement had at least one profile without damage by 280. Its separate repeat issued one ordinary attack on tick 280 if the target still had positive HP. All three profiles received the order in `westorder`. The other two repeat cases had a live target only on proposal 3. The first 280 packets and pre-order public samples matched the corresponding autonomous trial for each profile. In the west repeat, reference and control 4 still reached zero HP at tick 282 and first reported removal at 296. The explicit order did not restore damage for proposal 3.

## What the checks establish

Each recording had six fresh readers at focus -1 with army 0 view. The reference, proposal 3 and control 4 differed only in the level-zero UAA0310 model selection. See `readers.tsv` for the generated model digests. Each clean reader had a second observer. Its 361 states, eight checks, views and complete ordered entries agreed with the clean peer. Every reference replay matched the server states and checks. All 42 readers matched the 5,334 T02 registrations and read the intended scenario and model. There were seven warnings per reader outside checksum reports. All data here exclude shutdown tails.

An earlier centered observer requested the factory's command queue after its destruction began. That call failed on tick 272. The assessor rejected the attempt, restricted queue observation to the carrier and repeated the entire series. The accepted observers distinguished zero HP from later removal. The first failed attempt contributes no measurements to these tables.

The `e 50000000` entry differed on every beat from 5 through 360 in all three pairwise comparisons. For control 4 against the reference, it was the only differing entry. Proposal 3 introduced other differences after combat began. The two generated models isolate a functional dependency under the tested conditions. This does not identify the underlying weapon, any missing non-unit property, or a general solution for other placements. No beam, effect or model position was queried.

Public projectile creation means a `c` entry with a family-1 ID. The control already had two at beat 31. Every additional observed birth came after the target reached zero HP. Those counts cannot attribute the earlier damage to a specific projectile or rule out other weapons.

## Tables

* `scenes.tsv` pins inputs. The `order_if_live` column records the script condition. `outcomes.tsv` records whether the order occurred.
* `carrier.tsv` retains selected whole-unit samples. The observer measured ticks 5, 6, 7, 56, 100, 200, and every tick from 219 through 360. The queue column counts commands. Orientation uses WXYZ order.
* `health.tsv` records the target's initial HP, every observed HP change and removal. A dash on this table means the entity was removed. The target remained at its creation coordinates and orientation whenever its HP was positive.
* `projectiles.tsv` counts public creation entries by beat. `checks.tsv` records all scheduled checks. `entries.tsv` retains the first differing entry and the first outside the recurring non-unit entry.
* `deltas.tsv` compares by beat, lane and entity. It counts changed, added and omitted entries once each. The public comparison includes health, destruction, whole-unit position, orientation, movement flag, attack flag and carrier queue length.
* `readers.tsv` records exits, native mismatch totals, tail lengths and SHA-256 identities of the complete live streams. The `obs` suffix identifies an observer. The `cand3` and `cand4` prefixes refer to proposal 3 and control 4. A dash in other tables indicates no observation or no difference on that lane.

Run `node --test facts.test.mjs` in this directory to validate the retained data.
