# T85 · Ordinary sim-32 playback

**Sim-32 restored 75 live updates and lost none** on the four
[T06 recordings](../T06/runs.tsv). The change is confined to final2.
All eight ordinary readers completed. Every repeat reproduced all
five complete files, including later rows. Only final4 matched the
reference across all five files.

The [protocol](README.md) compares the [T76 reference](../T76/identity.md)
R, the [first sim-31 pass](../T80/findings.md) N and the assembled
sim-32 provider F. The table counts [ordered entry differences](ordinary-coverage.tsv)
against R on the same recording. Live includes beats 0 through 60.

| Field | Live rows | N differs | F differs | Later rows | N differs later | F differs later |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| final1 | 15,530 | 971 | 971 | 3,938 | 231 | 231 |
| final2 | 15,036 | 131 | 56 | 3,830 | 35 | 11 |
| final3 | 17,102 | 103 | 103 | 1,278 | 2 | 2 |
| final4 | 12,424 | 0 | 0 | 3,079 | 0 | 0 |
| Total | 60,092 | 1,205 | 1,130 | 12,125 | 268 | 244 |

Every ordered key agreed across readers. All 58,887 prior live matches
and 11,857 later matches stayed exact. The remaining differing entries
kept their N values. No ordered entry took a third value.

## Two restored objects

The two [changed keys](ordinary-keys.tsv) reproduce the
[isolated carrier result](../T82/flight-findings.md). The
[T76 identity records](../T76/identity-objects.tsv) associate both
objects with UAA0310.

* The inactive weapon `e 50000004` recovered on 5–71, restoring 56 live
  and 11 later updates.
* The attached UAA0303 aircraft `e 0000007d` recovered on 42–73,
  restoring 19 live and 13 later updates.

The only remaining final2 difference is the inactive UAL0401 weapon
`e 50000007` on 5–71. Across the four recordings, 27 live keys on
24 recording-local objects remain different. Entity and unit lanes
are counted separately.

## States, checks and native status

F and R first diverged at state and view 5 on final1 through final3.
The differences continued through state 72 and view 73 on final1,
through 71 on final2 and through 62 on final3. Final3 ended at state
63 and view 64. F matched N completely outside final2. There, F and N
differed at every state and view from 5 to their last rows.

Computed check 0 always matched. At 50, F differed from R on final1
through final3. Final2 produced a check distinct from both N and R.
Final3 lacked a stored report at 50, so both readers exited 0 despite
the computed difference. Final4 also exited 0. Each final1 and final2
reader exited 1 with one reported mismatch. All [attempts](ordinary-readers.tsv)
had eight other warnings and one traceback. None reported a script
error, crash or natural game end.

## Input verification

The runner checked the replay digest before and after each new pass,
seed 9821, the four field files, focus −1, army 0 and the same 5,334
registrations. Each F receipt has the same hash as N on that recording.
The [manifest and reader pins](ordinary-inputs.tsv) and [actual file
operations](ordinary-operations.tsv) identify the installation.
All F provider data operations used sim-32. Seven of nine mounted
packages had positive operations. Five reader-local package operations
are counted separately.

The [seven changed meshes](ordinary-models.tsv) list read and metadata
counts in final1 through final4 order. Each count applies to every
pass on that recording. All seven received a metadata request on each
field. URA0104 level 1 received no data read. The other six were each
read on one field. Across each recording the normalized names and
multiplicities of all positive operations and listings were unchanged.
Only [metadata counts](ordinary-metadata.tsv) varied from R, on five
blueprint names across the three providers.

Use [T80 profiles](../T80/streams.tsv) N1, N3 and R4 for the unchanged
files and [F2](ordinary-streams.tsv) for the new files. [Final2 states](ordinary-states.tsv)
supplement the [prior states](../T80/states.tsv). Live hashes end at
60. Key hashes cover CRLF entry lines only where any pair differs.
Four final1 key hashes exclude beat 5, which differed only in the older
sim-30 comparison.

Run `node --test ordinary-evidence.test.mjs` here for the public
crosschecks. These local tests leave runtime selector validity to the
separate observed controls. They establish no peer, lobby or full-match
result.
