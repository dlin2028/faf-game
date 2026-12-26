# T42 B14 A14 overlay results

The [seven failed calls](b14-requests.tsv) matched three earlier
measurements. Each had the same model, caller, rule, argument and
selector as its prior test. No new reference query was needed.

| Unit and caller | Selector | Errors | Loaded model | Earlier reference result |
| --- | --- | ---: | --- | --- |
| UEL0205 CreateSlider | `Turret_Recoil_Left` | 5 | sim-11 | [T35 A02 slot 3](../T35/model-queries.tsv) |
| URA0203 CreateTrail | `Exhaust_Left` | 1 | sim-11 | [T42 A11 slot 5](a11-model-queries.tsv) |
| DRL0204 CreateAttachedEmitter | `Turret_Muzzle_03` | 1 | sim-18 | [T42 B11 slot 20](b11-model-queries.tsv) |

The [trace](b14-observed.tsv) and [warnings](b14-logged.tsv) agreed
on all seven failed calls in order. The slider supplied no actor ID.
Its unique model read matched one T06 actor. The emitter and trail
reported their IDs to the observer.

The original reader did not [load URA0203](b14-reads.tsv). All overlay
readers loaded it once from sim-11. The earlier A11 negative control
used sim-15. In B14 the actual trail call failed on the sim-11 model.
The six [earlier emitter requests](b14-prior.tsv) all produced hits
at their measured slots. Counts apply to each playback independently.

## Historical comparison

The [profile](b14-inputs.tsv) mounted ten files from sim-18 above
sim-11 for the T35 A11 and A14 groups. The original [A14 game](../T35/a14.md)
ended at beat 17,923. Its server and reader agreed on all 17,924 shared
states and 359 scheduled reports.

The [retained overlay reader, T16 observer and ordinary reader](b14-playback.tsv)
agreed on all 5,334 registry entries, 17,758 states, 356 checks,
warning categories and the terminal verdict. All three ended at
beat 17,755 and returned exit code 1 without crashing.

Against both original streams, [3,116 states differed](b14-intervals.tsv)
starting at beat 14,642. Of 356 checks compared, 63 differed starting
at beat 14,650. Reports at beats 17,800, 17,850 and 17,900 fell
beyond game end. The overlay covered 166 fewer states than the original
server and 168 fewer than the original reader.

One AI fault remained. Missing mesh warnings fell from eight to five.
These results do not establish the cause of the gameplay differences.

Run `node validate-b14.mjs` in the T42 fixture directory.
