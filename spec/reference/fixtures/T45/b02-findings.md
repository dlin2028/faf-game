# T45 B02 Glasswater Narrows

The [five failed requests](b02-requests.tsv) matched three earlier
measurements. The [observer](b02-observed.tsv) and [warnings](b02-logged.tsv)
agreed on the order of the calls. Each model had one T06 actor.
The slider supplied no actor ID. The emitter and trail supplied IDs
that agreed with their model reads.

| Unit and caller | Selector | Errors | Model source | Earlier reference result |
| --- | --- | ---: | --- | --- |
| UEL0205 CreateSlider | `Turret_Recoil_Right` | 2 | sim-19 | [T45 A09 slot 4](a09-model-queries.tsv) |
| URL0202 CreateAttachedEmitter | `Turret_Muzzle02` | 1 | sim-11 | [T35 A14 slot 6](../T35/a14-model-queries.tsv) |
| UEA0304 CreateTrail | `Contrail_Left` | 2 | sim-11 | [T42 C11 slot 8](../T42/c11-model-queries.tsv) |

All three [reference results](b02-prior.tsv) match the model, caller,
argument, rule and selector. No new isolated test was needed.
The earlier C11 negative control used sim-18. The trail failure in
this run occurred on a sim-11 model.

## Earlier requests and provider reads

On UEL0205 the [observer](b02-earlier.tsv) counted two
`Turret_Recoil_Left` hits at slot 3 and eight `Turret_Muzzle_Right`
hits at slot 9. Both `Turret_Recoil_Right` requests failed. Slot 4
comes from the A09 reference test. Counts apply independently to
each playback. The trace does not assign individual calls to beats.

The [retained profile](b02-inputs.tsv) mounted six sim-19 files
above sim-11. Three [mounted files](b02-mounts.tsv) received one read
each per overlay reader and three received none. The original A02
reader [loaded](b02-reads.tsv) UEL0205 from sim-11 and never loaded
URL0202 or UEA0304. The overlay readers loaded all three.

## Historical comparison

The [original game](../T35/README.md) ended at beat 15,611. All
15,612 live states and 313 reports agreed with the original reader.

The [three overlay readers](b02-playback.tsv) agreed on all 5,334
registry entries, 15,190 states, 304 checks, [warning categories](b02-warnings.tsv)
and the terminal result. Each ended at beat 15,187 and returned
exit code 1 without crashing.

Against both original streams, [5,897 states differed](b02-intervals.tsv)
starting at beat 9,293. Of 304 checks compared, 118 differed starting
at beat 9,300. Nine reports from beat 15,200 through 15,600 fell
beyond the overlay run. It covered 422 fewer states than the original
server and 424 fewer than the original reader. These observations
do not establish a cause for the gameplay differences.

Run `node b02-validate.mjs` in the T45 fixture directory.
