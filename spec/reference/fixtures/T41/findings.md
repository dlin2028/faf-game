# T41 A02 emitter result

The reference resolved `Turret_Muzzle_Right` on `uel0205` at **slot 9**.
The same selector missed on the sim-16 overlay in the [final1 test](targets.tsv).

The [original A02 game](../T35/findings.md) logged two recoil failures.
With the overlay, the [observer](observed.tsv) recorded both recoil
requests as hits at slot 3. The only resolver errors were two
[attached emitter requests](requests.tsv). The reported ID and the
unique [model read](reads.tsv) identified the same T06 actor. No
selector trace carries a beat.

## Playback and coverage

The [overlay](inputs.tsv) mounted five generated files for the T35
A02, A06, A09 and A10 groups from sim-16 above sim-11 content. The
ordinary overlay reader, T16 plain reader and observer used the exact
retained profile and recording with focus of -1. Each read the model
once from the overlay. The original reader used the sim-11 model.

All [three overlay readers](playback.tsv) agreed on 5,334 ordered
registry entries, 15,614 states, 313 checks, all warning counts and
the terminal verdict. Compared with the original A02 reader,
[14 states differed](intervals.tsv), starting at beat 9,293. All
313 reports were present. Only beat 9,300 differed. The overlay
readers returned exit code 1 without crashing. The original and
overlay games ended at beat 15,611.

## Isolated lookup

The [controls](controls.tsv) used T06 final1 with the independent
test field. The negative arm kept all overlay mounts. Each observer
issued one validity request on the identified actor. The [reference
slot](model-queries.tsv) agrees with the logged result and model read.

The ordinary and observed readers matched on each provider through
beat 60. The [first differences](runs.tsv) between providers occurred
at state 5 and check 50. All four short runs reported no game end.
Both overlay runs had one checksum mismatch. Both reference runs had
zero. Retest the actual callback after supplying the binding.

Run `node validate.mjs` in the T41 fixture directory to check A02.
