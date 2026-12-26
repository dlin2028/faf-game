# T58 findings

**The URL0001 level-zero model alone explains the state 62 split through beat 174 on all six tested Atlas fields.** Giving sim-11 the complete sim-26 file reproduced every sim-26 state and check in the interval. Giving sim-26 the sim-11 file reversed the result. The two originals differ, so a one-file swap has minimum size. The experiment did not test every possible substitute.

The file is `content/units/url0001/url0001_lod0.scm`. Its size stayed at 336,540 bytes. The [two digests](changes.tsv) identify the earlier [F6 model](../T30/f6-arms.tsv) and the later [F8 model](../T34/f8/tools.tsv). Each of the 24 readers loaded its assigned copy once. Every reader also loaded the same URL0001 walk. Neither the walk nor a gameplay setting changed between arms.

## What the readers compared

The earlier T33 and T52 comparison involved separate live sessions. The [bounded protocol](protocol.md) used six new sim-26 recordings because the native replay reader cannot stop at a specified beat. Each new recording kept its T52 match bytes and replay header. Its server and sim-26 reader reproduced all 175 T52 live and reader states and the four checks. All six servers stopped at beat 174. No game ended.

Each field used one sealed recording across its four readers. The table gives the number of advances before each report for beats 0, 50, 100 and 150. All 24 reports were present. Five fields had different report arrival times from their T52 recording. Those timings were fixed within each field's four-way comparison.

| Field | Group | Seats | Advances | Report arrivals | Changed models read | Owners of changed entries |
| --- | --- | ---: | ---: | --- | --- | --- |
| A12 | Discovery | 2 | 185 | 0, 64, 102, 154 | URL0001 | 1 |
| A30 | Discovery | 8 | 187 | 0, 64, 114, 164 | URL0001, XSL0001 | 1, 5 |
| A08 | Held out | 8 | 175 | 0, 66, 114, 164 | URL0001, XSL0001 | 1, 5 |
| A25 | Held out | 6 | 187 | 0, 64, 114, 156 | URL0001, XSL0001 | 1, 5 |
| A22 | Held out | 4 | 185 | 0, 64, 104, 154 | URL0001, XSL0001 | 1 |
| A37 | Held out | 3 | 186 | 0, 64, 114, 154 | URL0001 | 1 |

The two [provider manifests](evidence.json) differ at 63 paths. Six files sit outside the mounts. Of the 57 model changes, 50 replace an existing file and seven add projectiles. Each trace shows metadata checks on 50 changed paths. Only one or two have data reads. The seven additions have no observed access. The traces span startup through shutdown and do not date individual reads.

URL0001 was the sole changed model read in both discovery fields. We tested it first, then froze both file identities before the four held-out trials. XSL0001 stayed with its base edition throughout. The [comparisons](comparisons.tsv) give every reader against each original.

| Binding | Base | URL0001 | States matching sim-11 | Checks matching sim-11 | States matching sim-26 | Checks matching sim-26 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| old | sim-11 | F6 | 175 | 4 | 62 | 2 |
| recent | sim-26 | F8 | 62 | 2 | 175 | 4 |
| forward | sim-11 | F8 | 62 | 2 | 175 | 4 |
| reverse | sim-26 | F6 | 175 | 4 | 62 | 2 |

Each row holds on each field. The two groups agreed on states 0 through 61 and checks 0 and 50. They differed on all 113 states from 62 through 174 and checks 100 and 150. There were no absent state or check rows.

## Where the difference appeared

The second seat's packet view changed at beat 62. Of 22,687 ordered entries across the six comparisons of originals, 1,017 changed. Every difference was an entity update in lane `e`, family 5, ordinal 0. Each owner in the table had one differing entry per beat through 174. The zero-based owners 1 and 5 correspond to seats 2 and 6, the faction 3 slots. Other entries, all entry counts, the other packet digests, and the army digest matched. Lane sizes agreed apart from the two reported checksum failures on each F6 read.

This pattern fits the [earlier beam observations](../T31/findings.md). Family 5 can also contain [script-created entities](../T20/README.md). The packet digest cannot identify a transform, an individual control, or the exact operation at beat 62. The [earlier construction tests](../T39/findings.md) found that movement could also affect helpers at birth. These six comparisons isolate the model file while keeping the walk fixed. They do not isolate a joint or explain later outcomes.

## Failures and warnings

The recording contains sim-26 checks. All 12 F6 reads exited with status 1 and two checksum failures. All 12 F8 reads exited with status 0. The reverse swap matched sim-11 in full over this interval and still failed native verification against the sim-26 checks. No process crashed or timed out.

Each of the six servers and 24 readers reported seven other warnings. The isolated application environment produced an AppData warning, two missing or empty preference notices, and two blueprint preference notices. The session script reported an unavailable preference getter. The field reported zero props. No missing model, selector, or discarded-object warning occurred in these bounded runs. The server and reader warnings belong to the respective native processes. They are separate from the differences in model reads.

## Recheck the evidence

Run these commands with Node.js 24 in this directory.

```text
node verify.mjs
node --test verify.test.mjs
```

The validator checks [file identities](pins.json), the candidate selection, the four bindings, the report schedule, the warning and read counts, and the packet summaries. It reconstructs the ordered state and check lines from [samples.tsv](samples.tsv), hashes them, and recomputes the comparisons. Stream hashes use UTF-8 lines with a final LF. File pins use their original bytes. The reader's complete state count includes three rows beyond the recorded advances. The packet writer may emit additional rows. All comparisons stop at 174.

Only the two stated project editions, one engine, six fields, fixed AI settings and this interval were tested. No conclusion about full replay compatibility or a production change follows.
