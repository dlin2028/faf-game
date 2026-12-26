# Desktop roster observations

All three launches used sim-9 and a private static launcher module. The
client processed its startup user command once and loaded the selected
scenario. Each recording has a single local command source for all armies,
no cheats, no mods, the 33 typed options, ScenarioFile and the engine's
simulation fixes. Every run exited normally at its requested tick. The
engine retained seven more advances than that stop and no EndGame.
These are bounded observations. None establishes a winner.

| Field | Seed | Occupied seats in launch order | Changes to options | Stop | Advances |
| --- | ---: | --- | --- | ---: | ---: |
| Relay Plain | 173 | 1 human Aeon team 2, 2 easy Seraphim team 3 | none | 112 | 119 |
| Ember Terraces | 34177 | 1 human UEF team 2, 3 adaptive Cybran team 3, 4 rush Seraphim team 3 | UnitCap 250, Score yes | 288 | 295 |
| Evening Locks | 10393 | 5 human Cybran team 2, 1 easy Seraphim team 3 | FogOfWar none, Score yes | 226 | 233 |

The first run loaded the game interface with two players. In the second
the player selected and moved unit zero at advance 100. Both AI programs
initialized. The scoreboard showed 1/250, both opponents with positive
scores, and the three occupied armies. The order and recording omitted
seat 2 entirely. The third mapped declared slots 5 and 1 to ARMY_4 and
ARMY_8 respectively. The local commander accepted a move at advance 101
near (436, 1196) on the chosen site near (430, 1198), not near (430, 502),
the start for slot 1.

The private recording digests in table order are

```text
71bc6ab115aef993c3fd8436babebc0ebbec5a688551e9f6d3bd14468e02152e
0ef1be8344e45f4012b4d02afaa32495b5033e34003e41e576a56f3e82bba656
5b311ba60db48bf2b2ab0d9628522a04efa7ac5b4fc838ea8a52a9f11ce7731e
```

The pref lookup warning continued to appear on startup. No additional
texture failures or in-session errors were observed. The [protocol](README.md)
requires separate playback and AI checks on the assembled version.
