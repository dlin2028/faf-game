# T766 · A fire order from the original 32-bit peer

The sim-132 Player hosted twice and joined twice on Syrtis Plateau.
The Player issued a Move toward the other spawn. The original peer
selected its commander, cycled to HoldFire and in two games cycled
again to HoldGround before contact. Both applications reached score
in all four games and reported the same ordered [outcomes](outcomes.tsv).

| Game | Player role | Peer states 0, 1, 2 | Player shots | Peer shots | First damage | First death | Result for Player | End |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| m01 | Host | 141, 152, — | 122 | 0 | 4,268 | 5,475 | Victory | 5,583 |
| m03 | Guest | 140, 151, — | 134 | 0 | 4,274 | 5,601 | Victory | 5,711 |
| m02 | Host | 144, 154, 164 | 122 | 122 | 4,273 | 5,480 | Both defeated | 5,535 |
| m04 | Guest | 140, 150, 161 | 122 | 122 | 4,274 | 5,481 | Both defeated | 5,535 |

The [ten changes](actions.tsv) first appeared one script tick after
their recorded prior advances. State 0 is ReturnFire, 1 is HoldFire
and 2 is HoldGround. Both commanders started in state 2. Times in
the middle columns are script ticks. The final column uses completed
reader beats. Each game has a distinct [seed and timing](games.tsv).

## What changed

In the [idle controls](../T764/README.md) both commanders fired 122
ordinary shots and both lost. The two hold games reproduced the
Player Move coordinates, timing and first shot of the corresponding
control. The peer took ordinary damage without returning fire. Its
[death weapon](deaths.tsv) still fired in state 1. The Player first
lost health one tick later. The two restored games again had ordinary
projectiles and pre-death damage from both sides. These cases exercise
restoration before contact only.

The [diagnostic extension](observe.lua) added fire state, call,
birth and death observations to the T764 motion measurements. The
[four probe reads per game](signatures.tsv) retained the clean live
comparison. All 744 ordinary gun calls yielded live projectiles at
the sampled muzzle XYZ. The [birth records](launches.tsv) include
the muzzle forward vector, projectile WXYZ and velocity. The
[tracked commanders](tracks.tsv) and [body samples](samples.tsv)
separate loss and disappearance from the death call. These are
replay observations. The original 32-bit application did not expose
live state streams, internal result beats or its selected fix list.

## Playback

The [eight native files](writers.tsv) have distinct headers within
each pair and identical command bytes. Both reporters supplied all
449 [scheduled checks](checks.tsv). Each set of 16 [clean reads](readers.tsv)
and 16 [installed reads](installed.tsv) covers 89,472 live states,
32 later states, 1,796 checks and 32 army results. Comparisons within
each game found no first unequal live operation. Each Player run and
clean read logged eight or nine warnings with one traceback. Each peer
run logged eight or nine warnings without a traceback. Neither desktop
reported a desync or required forced exit.

Follow the [fire order protocol](../../../changes/2027-01-02-combat-fire-orders.md)
and preserve the [key deliveries](keys.tsv). Supply the observed end
and Player role for both writers. For example, repeat these commands
for the two files from each game with fresh output directories.

```powershell
node tools/compare-replay.mjs syrtis-hold 5583 host two-seat $M01 $Player $Moved $First
node tools/compare-replay.mjs syrtis-hold 5711 guest two-seat $M03 $Player $Moved $Second
node tools/compare-replay.mjs syrtis-restore 5535 host two-seat $M02 $Player $Moved $Third
node tools/compare-replay.mjs syrtis-restore 5535 guest two-seat $M04 $Player $Moved $Fourth
node --test tests/neroxis-fire-orders.test.mjs tests/neroxis-fire.test.mjs tests/peer-control.test.mjs
```

The private controller used loopback. The peer bound UDP on all
interfaces. The two map copies were prepared locally. Public FAF
admission and automatic map delivery remain open. Playback on the
opposite desktop is a separate check.
