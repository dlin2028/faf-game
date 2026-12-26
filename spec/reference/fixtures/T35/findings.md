# T35 Atlas recoil observations

The reference resolved `Turret_Recoil_Left` on `uel0205` at **slot 3**.
Sim-11 returned a miss in the same test. The project had no earlier
observation for this model and selector.

## A02 Glasswater Narrows

This [case](trial.tsv) belongs to the 54-field T33 capacity series.
Its original eight-player game ended at beat 15,611. The server and
reader agreed on all 15,612 live states, 313 scheduled checks and 313
ordered reports. Both logged two failed `CreateSlider` calls during
rack recoil.

The [three readers](playback.tsv) used the same recording, sim-11 manifest,
field files and focus of -1. The original reader and the T16 pair agreed
on 5,334 ordered registry entries, 15,614 states including the tail,
313 checks, game end and warning categories. Each logged 100 warnings.

The [observer](observed.tsv) recorded exactly two resolver errors.
Both [calls](requests.tsv) used argument 2 under the actor rule.
The observer reported no blueprint ID. Each reader read the same
level-zero model once. The model maps uniquely to `uel0205` in T06.
The 1,168 ordinary misses count separate lookup results.

## Isolated final1 test

The [T06 controls](controls.tsv) used identical recording and field files.
At registration, each observer called `IsValidBone` once on the confirmed
actor with the exact requested name. Both native lookups agreed with the
logged validity and the positive model read. The [target](targets.tsv)
preserves the negative control. The [query](model-queries.tsv) records
the reference hit.

Each observer matched its own ordinary reader over 61 states and two
checks. Between providers, the [first differences](runs.tsv) occurred at
state 5 and check 50. All four short controls reported `ended=False`.
Both sim-11 runs had one checksum mismatch. Both reference runs had zero.
The test establishes a lookup. The game still needs a replay test with
the new binding and a fresh match.

Run `node validate-atlas.mjs` in the T35 fixture directory to verify A02.
