# T764 · Local combat with the original 32-bit application

Both games finished from one ordinary Move. The sim-132 Player
moved toward the opposing spawn. The other seat took no orders.
Both commanders fired automatically. The two desktops reported
defeat for each army in both games and reached score. Neither
recording contains an explicit attack or self-destruction.

| Player | Move | First movement | First shot | First hit | Death calls | Both defeats | End |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Host | 143 | 152 | 4,261 | 4,268 | 5,475 | 5,501 | 5,531 |
| Guest | 143 | 152 | 4,267 | 4,274 | 5,481 | 5,505 | 5,535 |

Move uses the number of recorded prior advances. Motion, projectile
and damage times are script ticks. The [army outcomes](outcomes.tsv)
and [game end](games.tsv) use completed reader beats. The [death gun calls](deaths.tsv)
use weapons 6 and 5 respectively. Each origin equals its commander's
position in the first zero-health sample one tick later. Both live
applications reported the same ordered results. No per-beat states,
fix selection or result beats are available from the 32-bit desktop.

## Native recordings and checks

Each [writer](writers.tsv) kept its native recording. Each pair has
distinct headers and identical command bytes. Both reporters supplied
every [scheduled check](checks.tsv). The [eight clean reads](readers.tsv)
and [eight installed reads](installed.tsv) each cover 44,272 live states,
16 later states, 888 scheduled checks and 16 army outcomes. The four
configurations reproduced the states, computed checks, lane sizes,
ordered synchronization streams and registries within each game.
No first unequal live operation was found.

Each live peer logged ten warnings. The Player logged ten as host,
nine as guest, and one traceback each. Each clean read had nine
warnings and one traceback. The Player logged two messages per game
for a failed [rank indicator](../../../changes/2027-01-02-rank-indicators.md)
lookup. Neither application reported a desync or forced exit.
The peer bound UDP on all interfaces. The local controller addressed
the two processes on loopback.

## Combat observations

Each unmodified read was repeated with the extended [motion probe](../../../changes/2027-01-02-one-seat-combat.md)
and then the [fire observer](../T766/observe.lua) on a private map
script copy. The [fire reads](signatures.tsv) retained all clean
streams and reproduced the motion probe on all 88,544 rows.
All four diagnostic readings of a given game had identical motion
and fire events. The [tracks](tracks.tsv) record the nearest live
distance, each body, first loss, disappearance and the number of
health decreases. The [selected samples](samples.tsv) preserve world
XYZ and WXYZ from Lua XYZW as signed binary32 hex words.

Both guns stayed in state 2. Each made 122 calls and produced 122
live projectiles per game. All 488 [births](launches.tsv) matched
the sampled muzzle XYZ exactly. Preserve the forward vectors,
quaternions and velocities as read at creation. Death calls precede
the first sampled zero health by one tick. Count earlier ordinary
damage separately. These games provide the two idle controls for
[the peer fire orders](../../../changes/2027-01-02-combat-fire-orders.md).

## Repeat

Follow [T764](../../../changes/2027-01-02-one-seat-combat.md) with
the T688 original application and T746 Player inputs. Keep the
two private map copies and record the exact resulting header
and command regions. Supply an independently measured end and the
Player role regardless of writer. Use both writers of each game
on the [two relocated installations](../T744/README.md) with fresh
output directories.

```powershell
node tools/compare-replay.mjs syrtis-approach 5531 host one-seat $M01 $Player $Moved $First
node tools/compare-replay.mjs syrtis-approach 5535 guest one-seat $M03 $Player $Moved $Second
node --test tests/neroxis-approach.test.mjs tests/neroxis-combat.test.mjs tests/neroxis-fire.test.mjs
```

The local matches and installed reads leave normal FAF lobby
admission, automatic map delivery and public replay exchange open.
Desktop playback is counted separately.
