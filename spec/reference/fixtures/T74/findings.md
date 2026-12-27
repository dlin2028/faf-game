# Two generated models reproduce the final4 differences

On one FAF 3840 recording, switching only **XSB2301 and UEA0001** to their generated models reproduced the full sim-30 result. Restoring those two inputs in an otherwise generated provider restored the reference result. The [combined and converse readers](runs.tsv) matched their respective controls byte for byte in all five [measured files](streams.tsv). These are the state, scheduled check, army 0 view, ordered entry and registration files.

## First differences

R matched [T06 final4](../T06/samples.tsv) on all 61 published states and both computed checks. A, B and F each matched R through beat 4. All four then had distinct states on every beat from 5 through 60. They agreed at check 0 and produced four different values at check 50. [Every changed entry](updates.tsv) was an entity update. The creation keys, unit update records and army digests agreed.

| Reader | Result against R through beat 60 | Changed entry rows |
| --- | --- | ---: |
| A with XSB2301 alone | Only `50000004` differed | 56 |
| B with all except XSB2301 | Only `00000048` and `00000049` differed | 112 |
| F with full sim-30 | All three differed | 168 |

At each affected beat, A matched F exactly on the first entry and R on the other two. B did the reverse. Among the [follow-up controls](controls.md), UEA0001 alone in C matched B. Effect sphere01 alone in D matched R. Both together in E matched B. Combining XSB2301 and UEA0001 in G matched F. Omitting both in H matched R. These equalities cover the full five files, including later output. They establish the effects of the input choices in this test. They leave the responsible model fields open.

## Object identities

The [observer](objects.tsv) recorded the same relationships at ticks 5 and 50 in all four first-stage cases. Object `50000004` in hexadecimal reported decimal 57 as both its parent and its launcher. The handle matched the registered XSB2301. The beam reported disabled at both observations. Its status between samples is unknown.

The other two objects were units. ID 73, XSS0303EF, reported ID 72, ZXA0003, as parent. ID 72 reported parent 1342177285. The observer did not identify that parent's type. Neither unit matched a scenario registration handle. The main XSS0303 model came from the retained packages throughout. The UEA0001 intervention isolates an input dependency. It does not identify a unit as UEA0001 or establish how the parent was created.

## Coverage and limits

The original test stopped at beat 60. Each reader produced [12 more states and 13 more views](coverage.tsv), with 3,079 later entries. The beam update last appeared at 71. The two unit updates continued through 73. The final state at 72 agreed between R and A and between B and F. There was no state row at 73 or later scheduled check. [Pairwise differences](comparisons.tsv) keep those rows separate from the 12,424 entries through beat 60.

Both recorded reports were present. The [beat-50 report](../T59/a29-coverage.tsv) followed 64 advances. Four readers recorded zero mismatches and exited 0. Nine recorded a single mismatch at 50 and exited 1. All thirteen reported no crash and no natural end. Each logged eight warnings outside checksum mismatches and one traceback. No error line or script error was observed. The four instrumented readers reproduced their own ordinary reader's five measured files exactly.

Each reader made 9,779 positive file operations. These comprised 9,686 package operations, 88 residual operations and five operations for initialization, recording, terrain, save and script. The residual operations covered 87 distinct paths, including a repeated blueprint access. The sorted residual names and operation counts agreed across readers. Trace lengths varied by one row. File equality above covers the measured streams only. These local playbacks on a synthetic field supply no completed match, lobby admission or reciprocal replay result.
