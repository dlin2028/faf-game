# T100 · Which requests returned on Outer Beacon?

Three of the [five earlier requests](checks.tsv) ran again in A29.
All 383 calls to the same API resolved to their specified slots.
The other two models loaded, but neither earlier request ran. The
drop from 60 to nine warnings alone would have hidden this distinction.

| Model | Matched API calls | Returned slot | Other calls on this name |
| --- | ---: | ---: | ---: |
| UAA0203 | 333 | 10 | 333 projectile calls |
| URS0201 | 4 | 39 | 2 projectile calls |
| UES0202 | 0 | Unobserved | 0 |
| URA0104 | 0 | Unobserved | 0 |
| XSL0303 | 46 | 10 | 0 |

The [other calls](earlier.tsv) also resolved. Do not count them
as repeats of an emitter call.

## Independent checks

Use the [method](method.md) and the unmodified sim-32 recording.
The [ordinary and instrumented readers](readers.tsv) agreed with
the [T86 reader](../T86/outcome.tsv) on all 49,428 live states,
two later states, 989 computed checks and 5,334 registrations.
The game ended at 49,427 with the [same army results](../T86/armies.tsv).
All [stored reports](reports.tsv) covered their scheduled beat.
Of 989 reports, 40 arrived at that beat and the largest delay
was 19 advances. The recording had 49,440 advances.

Both isolated readers emitted one [additional startup notice](notices.tsv)
about an unavailable profile directory and made one extra metadata
lookup under [the meshes package](access-differences.tsv). The remaining
reader warning categories agreed in order. The [operations](access.tsv)
and [positive model reads](reads.tsv) identify no new input.

Two passes over the native trace found the same 8,826,354 [operations](statuses.tsv).
A separate byte check reproduced 4,655 selected offsets. Trace SHA-256
is `417e2fc72f97f4a3ec68fd7db16e010a40949dbcfba1d04d9ce6ebf890b39d52`.
No independent counter covers calls before logging. Preserve the
[3,051 ordinary misses](observed.tsv) separately from errors. No
invalid or [ambiguous calls](unresolved.tsv) appeared.

## Nine errors on seven new pairs

The [ordinary warnings](warnings.tsv) agree with [error order](error-order.tsv)
in all four roles. The [query positions](positions.tsv) order calls.
They do not identify the simulation beat. The [seven requests](requests.tsv)
map to three [actors](actors.tsv) with distinct T06 registrations.

* URS0201 made two requests each for `CannonBarrel_L` and
  `AA_Barrel_L02`. A success on `AA_Barrel_L01` says nothing
  about the second barrel.
* URA0104 failed once on `Front_Right_Leg03_B02`. A prior
  measurement with this spelling belongs to URA0107.
* XEA0306 failed once for each of four muzzle names in order
  03, 04, 01, 02.

None has a [same-model result](prior.tsv) in the 41 earlier
measurement tables. Use [T104](../T104/method.md) to test the
creation-time names, keeping the XEA0306 family in reserve. No
slot follows from the spelling, another actor or the absence of
a warning. The [T101 test](../T101/method.md) asks separately
which input changes the first differing state.

For the table digests use [T79's byte rules](../T79/attribution.md).
Join by group within each table family. Earlier pairs and new
errors each start at group 1. These results concern one local
recording on an independent field. They establish no original-map,
peer or lobby agreement.
