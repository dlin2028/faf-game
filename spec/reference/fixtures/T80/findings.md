# T80 · Combined sim-31 controls

On the four fixed FAF 3840 recordings, sim-31 restored **1,584 of 2,789 differing live updates**. Every update that matched before still matched. Only final4 matched the reference across all five files. Its repeat did too.

[The protocol](README.md) compares R, the reference, with S, sim-30, and N, the assembled sim-31 installation. Each comparison uses one [T06 recording](../T06/runs.tsv) and the [T76 controls](../T76/identity.md) for that recording. The [six model changes](../../../changes/2026-12-26-launch-controls.md) ran together.

## Entry differences

Counts below compare each generated provider with R. The [coverage table](coverage.tsv) separates live beats 0 to 60 from the later reader output. Every complete reader produced the same keys in the same order within its recording.

| Recording | Live entries | S differs | N differs | Restored | Third values | Later S / N differences |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| final1 | 15,530 | 1,031 | 971 | 60 | 288 | 242 / 231 |
| final2 | 15,036 | 467 | 131 | 336 | 0 | 113 / 35 |
| final3 | 17,102 | 1,123 | 103 | 1,020 | 0 | 90 / 2 |
| final4 | 12,424 | 168 | 0 | 168 | 0 | 37 / 0 |
| Total | 60,092 | 2,789 | 1,205 | 1,584 | 288 | 482 / 268 |

Of the 1,205 remaining live differences, 917 retained the sim-30 value. The other 288 took a third value, all on final1. Decimal IDs 93, 94, 97, 98 and 117 changed at beats 6 to 60. ID 116 changed at 48 to 60. All six continued through 73, adding 78 third values. IDs 93, 94, 97 and 98 matched R at 5. These intervals reproduce the T76 C12 pattern. The [key records](keys.tsv) count entity and unit updates separately, leaving 29 live keys on 26 recording-local objects.

Relative to the T76 C12 screen, N restored the remaining UEB0304 update group on final1, plus the URB0304, URB4201 and XRB2309 groups on final3. The latter unit is the observed dependent in the XRB2308 test. Final3 now differs only on the two [objects](../T76/identity-objects.tsv) launched by URL0001 and URL0402. The first differs at 12 to 58. The second differs at 5 to 62. Final2 and final4 reproduce the complete C12 files. No unexpected object gained a difference, including after 60.

## Reader boundaries

The first differing [state](states.tsv) and view under N were at 5 on final1 to final3. Both streams remained different through their endpoints on final1 and final2. On final3 they differed through 62, then matched at state 63 and views 63 and 64. Final1, final2 and final4 have 12 later states and 13 later views. Final3 has three later states and four later views.

Computed check 0 always matched. At 50, S differed on all four recordings and N differed on final1 to final3. Only final3 lacks the stored report at 50, so its readers exited 0 despite that difference. Of the [nine sim-31 readers](readers.tsv), five exited 1 with one reported mismatch and four exited 0. Each logged eight other warnings and one traceback. None reported a crash, script error or natural end.

Series 72 on final1 lacked view 73 and its 286 entries. The two files were exact prefixes. The state, check and registry files matched series 71. This short repeat has its own profile N1x and supplies no full-file match. Series 73 reproduced all five files from series 71. On the other recordings series 72 reproduced series 71 directly.

## Inputs and verification

[Input hashes](inputs.tsv) identify the two manifests and six installed models. UEA0001 has the same hash as in T76 C12. Positive reads confirmed the intended files on each recording. All sim-31 residual operations used its own content. Receipt hashes alone cannot identify the provider.

The [operation counts](operations.tsv) agree within each recording after normalizing provider roots. Seven of the nine mounted packages had positive data operations. The earlier T76 package totals also include five reader-local NX2 operations. The names and multiplicities of maps, reads, opens and directory listings agreed. Only metadata counts varied. Three blueprint names in the effects, environment and meshes packages account for the signed stat deltas against R. No metadata name was added or dropped.

Run `node --test evidence.test.mjs` here to check the screened tables. [Stream profiles](streams.tsv) group identical native files. Live hashes cover lines through 60. Key hashes cover the ordered entry lines for that key on beats where any pair differed. Both retain original CRLF endings. Intervals are inclusive. These local measurements leave the separate placement failures open and establish no peer replay exchange, completed match or FAF service result.
