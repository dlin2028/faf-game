# Custom desktop recordings

The [launcher](../../../changes/2026-12-26-custom-skirmish.md) produced three native games on sim-10. The [reader](../../../changes/2026-12-26-skirmish-recordings.md) inspected the unchanged raw files. The scorer then replayed each in the independent x64 reader using the same installation. The recordings and local logs stay private.

| Trial | Installed field | Participants | Seed | Desktop stop | Recording advances | Reader states | Matched checks |
| --- | --- | ---: | ---: | --- | ---: | ---: | ---: |
| a | Ember Terraces | 3 of 4 | 34,177 | tick 258 | 265 | 268 | 6 of 6 |
| b | Evening Locks | 8 of 8 | 16,777,215 | tick 187 | 194 | 197 | 4 of 4 |
| c | Relay Plain | 2 of 2 | 2,958,341 | result | 331 | 330 | 7 of 7 |

The first two games used Play.ps1 with the `-TestTicks` option on the desktop client. Neither reached a game end. The third used the validated Play.ps1 plan with private desktop input. The engine selected the seed in c. The [faction and team assignments](sim-10/seats.tsv) retain the human-first order. Each recording used the single command source West. Each game initialized the requested number of AI opponents. The [runs](sim-10/runs.tsv) identify settings differing from T01 defaults. `textures` counts missing texture warnings. No such warning appeared. Every reader reproduced the complete ordered registry.

* In a, the second seat remains empty. Army 3 and army 4 oppose West together. The unit cap is 250 and the score is visible.
* In b, West uses the fifth start. The installation lists the starts in reverse order. The recorded name is ARMY_4, followed by CPU1 as ARMY_8. Inspecting only the numeric slot would miss this distinction. This game exercised seven AI choices, fog off, unlocked teams, visible score, a unit cap of 125 and the one-minute no-rush setting.
* In c, the [movement order](sim-10/commands.tsv) appears after 101 advances. A self-destruct request followed at 169. The desktop log reported the human defeat at 245, the AI victory at 297 and the final statistics update at 321. The reader reported game end at 327. The movement table excludes opaque callback envelopes. The callback payloads, final stats and advance count are insufficient to infer that end beat.

The desktop supplies scheduled report values. The reader supplies the state count and checks. The table does not assert per-tick equality against an unobserved desktop stream. The [portable tests](recordings.test.mjs) cross-check the participants, map order, allowed settings, strict inspection and coverage against the inputs and reject twelve altered controls.
