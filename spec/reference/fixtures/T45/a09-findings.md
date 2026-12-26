# T45 A09 Lacuna Basin

The reference resolved `Turret_Recoil_Right` at
[slot 4](a09-model-queries.tsv) on **UEL0205**. Sim-19 missed it.

The [failed slider request](a09-requests.tsv) came from UEL0205.
The warning and the native request supplied no actor ID. The native
record identified the loaded model, and its path matched one
[T06 actor](../T06/actors.tsv). The observer saw one error in
2,654,804 [selector operations](a09-observed.tsv). The other 1,179
ordinary misses were outside this test.

## Playback

The [sim-19 game](a09-trial.tsv) used eight players, seed 4165 and
focus −1. All 13,276 live states and 266 scheduled checks matched the
original reader. All 266 recorded reports agreed with those checks.
Eight arrived on the scheduled beat. The game ended at beat 13,275.
The reader retained two extra states.

The [three readers](a09-playback.tsv) agreed on 5,334 ordered registry
entries, 13,278 states, 266 checks and the terminal result. Each read
the model once from sim-19. All returned exit code 0 with no checksum
mismatches. The [warning counts](a09-warnings.tsv) matched across all
readers. The server had one fewer warning.

## Isolated lookup

The [final1 controls](a09-controls.tsv) used a separate T06 recording.
Each observer issued one validity request on UEL0205. The native
lookups, validity logs and model reads agreed. Both providers matched
their own plain readers through beat 60.

The providers [first differed](a09-runs.tsv) at state 5 and check 50.
Both sim-19 runs recorded one checksum mismatch and returned exit
code 1. Both reference runs returned exit code 0 with no mismatches.
None of the four short runs reached game end. These differences do
not establish a cause. Retest the actual slider callback after
supplying the binding.

Run `node validate-a09.mjs` from the T45 fixture directory.
