# T48 B14 historical Whelk Shoals results

This test kept the [original sim-11 A14 recording](../T35/a14.md).
The base game ended at beat 17,923. Its server and reader agreed on
17,924 shared states and 359 reported checks. The [sim-18 overlay](../T42/b14-findings.md)
and [fresh sim-20 game](a14-findings.md) have separate histories.

The [sim-20 overlay](b14-inputs.tsv) ended at beat 15,731. Against
both original streams, [6,379 states differed](b14-intervals.tsv)
starting at beat 9,355. Of 315 checks compared, 127 differed
starting at beat 9,400. The 44 reports from beat 15,750 through
17,900 fell beyond the overlay run. It covered 2,190 fewer states
than the original server and 2,192 fewer than the original reader.
The observations do not establish what caused the drift.

The [three overlay readers](b14-playback.tsv) agreed on 5,334 ordered
registry entries, 15,734 states, 315 computed checks, all
[warning categories](b14-warnings.tsv) and the terminal outcome.
Each returned exit code 1 without crashing. All preserved the single
AI fault.

## Recoil attribution

The [observed error](b14-requests.tsv) came from UEL0205. Neither
the [warning](b14-logged.tsv) nor the native slider request supplied
an actor ID. The loaded model matched one T06 actor. This was the
[observer's only selector error](b14-observed.tsv).

The [T45 A09 measurement](../T45/a09-model-queries.tsv) resolved
`Turret_Recoil_Right` on the same model at slot 4. The
[prior control](../T45/a09-controls.tsv) missed it on sim-19. The
sim-20 model has the same digest as the [earlier donor](../T45/b02-mounts.tsv).
The actual sim-20 request failed. There was no new isolated lookup.

Of the [16 mounted files](b14-mounts.tsv), only UEL0205 received a
read. On that actor, the [earlier calls](b14-earlier.tsv) produced
one `Turret_Recoil_Left` hit at slot 3 and four `Turret_Muzzle_Right`
hits at slot 9. None of the other eight previous requests ran.
Their [models](b14-reads.tsv) were absent from the overlay playback.

Run `node validate-b14.mjs` in the T48 fixture directory.
