# A producer barrier delivered every live check in eight new recordings

**The missing and additional reports originate in the producer's command timing.** A check can be computed and visible to the server while still waiting to enter the recording. A simulation running ahead of the server can also issue a report for a beat that the server will never consume as live. The [private producer change](integration.md) bounds how far the command queue can cross a scheduled check. It leaves the simulation, recording format, reader and strict verdict rules alone.

All eight gated trials passed on sim-29. The flag-off version of the same binary reproduced both failure types. This supports a separate, opt-in diagnostic for local games. The original T52 and T60 identities and failures stand.

## Retained recordings

I rechecked both sets in [their original order](positions.tsv). This included original launch arguments, executable hashes, manifest identity, match bytes, closed recordings, native state and check rows, warnings, access, registry, T51 results, verdicts and batch summaries. A second [command scanner](checks.mjs) counted unit advances and compared the source, position and digest of every report with the project parser. The provider check here used the retained manifest and metadata. The original runs remain the evidence for the installed files present at launch.

| Same-build cohort | Strict passes | Required checks | Covered | Missing | Extra | Recorded | Maximum lag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| T52 default 150 ms | 45/54 | 12,310 | 12,304 | 6 | 3 | 12,307 | 90 |
| T60 selected 25 ms repeats | 10/12 | 2,250 | 2,250 | 0 | 2 | 2,252 | 10 |

All six T52 losses were the last required report. The result followed that check by one to nine beats. Each stream closed with exactly E+1 advances. The producer and reader computed the same required value. Neither that value nor its absence establishes how many commands were pending at shutdown. The closed recording only shows what reached the decoder.

| Capture | Last live beat E | Extra beat B | Prior advances A | Final advances N | Reader at B |
| --- | ---: | ---: | ---: | ---: | --- |
| T52 A39 | 6,699 | 6,700 | 6,700 | 6,712 | Same digest in shutdown |
| T52 A38 | 9,299 | 9,300 | 9,303 | 9,310 | Same digest in shutdown |
| T52 A43 | 9,095 | 9,100 | 9,103 | 9,109 | No sample beyond 9,097 |
| T60 A39 | 6,699 | 6,700 | 6,700 | 6,701 | Same digest in shutdown |
| T60 A38 | 9,299 | 9,300 | 9,300 | 9,301 | Same digest in shutdown |

Each extra names the next scheduled beat and has a following advance. A43's extra value remains unverified. Shutdown equality in the other four cases cannot supply a live report. All five remain failures. T60 used a selected group and cannot estimate an unconditional pass rate.

## Three producers on the same short input

[The bounded experiment](native.md) used one Lichen Court match with separate producer identities and a common pinned reader. Each cell gives the strict result and the number of recorded unit advances. The two private columns used the identical binary.

| Cap E | Pinned producer | Private flag off | Private flag on |
| ---: | --- | --- | --- |
| 49 | Pass, 50 | Pass, 50 | Pass, 50 |
| 50 | Missing 50, 51 | Pass, 62 | Pass, 52 |
| 51 | Missing 50, 62 | Missing 50, 52 | Pass, 53 |
| 99 | Extra 100, 108 | Extra 100, 109 | Pass, 100 |
| 100 | Pass, 110 | Pass, 113 | Pass, 102 |
| 101 | Pass, 111 | Pass, 115 | Pass, 110 |
| 575 | Pass, 585 | Pass, 586 | Pass, 586 |

The [21 attempts](native.tsv) produced identical live state and check sequences within each triple. Each producer covered 1,032 live states and computed 25 scheduled checks. The five failed controls made the bounded run exit 1. Counts alone would miss both flag-off failures, since one missing and one additional report left that producer with 25 total.

Every gated report arrived at exactly its own prior-advance count. At 50, 51 and 100 the gate observed an empty publication queue and waited. At 49 and 99 the reader computed the next scheduled value during shutdown, while the recording contained only the live interval's reports.

## A game that reached a result

On sim-29 A13 Silence Ridge the pinned and both private configurations all ended at 4,075. Each reader matched 4,076 live states and 82 checks. Test1 won at 4,045 and Test2 lost at 3,993. The armies built 129 and 56 units respectively. The [independent outcome receipts](outcomes.tsv) agree across 4,078 frames, both shutdown states, 608,120 sync bytes and both file hashes.

| Producer | Advances | Final report for 4,050 after | Maximum lag | Strict and outcome |
| --- | ---: | ---: | ---: | --- |
| Pinned | 4,089 | 4,055 | 14 | Pass |
| Private flag off | 4,085 | 4,064 | 33 | Pass |
| Private flag on | 4,078 | 4,050 | 0 | Pass |

The gated server waited for the next publication here as well. All readers loaded the required commanders and registered the same 5,334 entries. Access counts varied. The three A13 readers made 199, 200 and 201 read operations in that order, each using 35 generated models. Each short process retained one preferences fault and six other warnings. Each A13 process retained one preferences fault, one location lookup warning and seven other warnings. See [per-process counts](warnings.tsv).

## Scope

This is one natural two-seat game and seven bounded stops on a second two-seat match. It does not repeat the 54 original results on a changed binary. It does not establish behavior with people, network peers, restores, other check periods, mods or other engine versions. Timing and file hashes can change between runs. Future releases need their own producer identity, complete outcome series, performance measurements and failure records. The [reproduction instructions](reproduce.md) keep the portable checks separate from those future runs.
