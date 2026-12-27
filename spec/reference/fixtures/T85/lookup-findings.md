# T85 · Runtime lookup results

All five names that [sim-30 missed in T79](../T79/short-lookups.tsv)
resolved on [sim-32](../../../forms/sim-32/edition.json) at their
measured reference indices. For each [target](lookup-results.tsv),
both lookup readers made one direct read of the level-zero model
from this installation. The observer recorded one positive native
`IsValidBone` test and the same script result. The plain reader
ran without selector capture. Its zero captured calls say nothing
about whether an individual name resolved.

| Field | Unit | Name | Zero-based slot |
| --- | --- | --- | ---: |
| final1 | UES0202 | Back_Turret02_Projectile03 | 24 |
| final2 | UAA0203 | Turret_Muzzle04 | 10 |
| final3 | URA0104 | Char02 | 4 |
| final3 | URS0201 | AA_Barrel_L01 | 39 |
| final4 | XSL0303 | Exhaust_Center | 10 |

## Reader identity and playback

The [three binary digests](lookup-tools.tsv) identify distinct readers.
The [T80 reader](../T80/inputs.tsv) ran both ordinary passes. The
[T79 plain and observer binaries](../T79/readers.tsv) ran the two
lookup passes on each field, with the original T79 script instrumentation
only on the observer. The first private verification rejected an ordinary
receipt because it expected the T79 plain digest. Correcting the role
mapping verified the existing files. No run or digest changed.

All eight [lookup passes](lookup-readers.tsv) matched both
[ordinary passes](ordinary-readers.tsv) on the corresponding recording
for the complete states, computed checks, 5,334 registrations and
[ordered warning categories](lookup-notices.tsv). The
[comparisons](lookup-comparison.tsv) include 61 live states and all
12 later states on final1, final2 and final4. Final3 has three later
states. Every pass computed checks at 0 and 50.

The [seven stored reports](lookup-reports.tsv) cover four recordings.
All beat 0 checks matched. On final1 and final2 the beat 50 check
differed from the recording. Both lookup readers on each field
reported one mismatch, logged a checksum warning and exited 1.
On final3 the check also differed from the [T06 value](../T06/samples.tsv),
but its recording lacks that report. Both readers exited 0. Final4
matched both checks and both readers exited 0.

The [public checks](lookup-runtime.test.mjs) reconstruct state and
check bytes from the [ordinary output](ordinary-streams.tsv) and
[repeated T80 profiles](../T80/streams.tsv). These creation-field
lookups establish a narrow interface result. They do not test a full
A29 game, effects in combat, another client or the FAF service.
