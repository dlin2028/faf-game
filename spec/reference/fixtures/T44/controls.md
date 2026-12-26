# What changed in the controlled AI games

The Whelk Shoals location errors followed **army defeat** messages in both games. Commander deaths alone did not predict them. The three Three Cairns games all had the same startup warning, including the game with a different first AI.

## Whelk Shoals

Keep sim-18, the field and seed, eight players, armies, rule choices, starting order and the ordinary command lead. Replace only the victory value. The serialized matches differ by that token alone. Compare [server and reader records](controls.tsv) separately from the differences between games.

| Victory rule | Commander kills | Defeats | Location errors | Last beat | Live checks | Recording reports |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Demoralization | 4 | 4 | 3 | 16,819 | 337 | 337 |
| Eradication | 4 | 1 | 1 | 28,000 limit | 561 | 560 |

Under Demoralization the location errors followed three different defeats. The server's first three kill messages occurred on lines 344, 499 and 560. Corresponding defeat lines were 346, 500 and 565. Location errors occurred on lines 364, 509 and 570. There was no fourth location error before the game ended. Under Eradication the first three kill lines were 346, 473 and 561. No defeat or location error appeared in that interval. A fourth kill line appeared at 606, the only defeat at 640, and the only location error at 641. Directly inspect the [ordered event ledger](control-events.tsv) for both processes.

The two games first differed at state 10,041 and check 10,050. The Eradication run had no winner or final build statistics. The original collector rejected the reader length. A separate check of the unchanged recording and native files under the [stopped game procedure](../T33/stops.md) confirmed 28,001 matching live states, three additional reader samples, 561 matching checks and the missing report at 28,000. The stopped game fails strict acceptance.

Those log lines do not supply engine ticks or the caller's army. A defeat could cause removal of a manager, or the caller could be unrelated. The two games provide no basis for rewriting a shared script or adding markers to this field.

## Three Cairns

All three sim-11 games began with the same seed and two easy opponents. The baseline and explicit 150 ms repeat used rushcheat as the first AI. The comparison changed only that value to adaptivecheat. The warning about missing initial build input appeared on server line 145 in **every** run, before any commander kill. The [warning counts](control-warnings.tsv) include every other warning as well.

| First AI | Built by seats 1, 2, 3 | Result beat | Replay |
| --- | --- | ---: | --- |
| Rush, default timing | 152, 38, 21 | 3,447 | Extra report at 3,450 |
| Rush, explicit 150 ms | 152, 38, 21 | 3,447 | Extra report at 3,450 |
| Adaptive, default timing | 173, 61, 24 | 4,103 | Pass |

The two rush runs agree on every live state and check. With adaptivecheat the first change was at state 193 and the first changed check at 250. Every game ended with team 2 winning and each reader followed its own server in every comparison. The shared warning does not establish that a particular army failed to build, or that the map caused it. No controller, model or map was altered for these runs.
