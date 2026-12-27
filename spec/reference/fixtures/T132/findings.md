# T132. A missing placement key changes the reported operand

All five selected energy placements produced one lookup of numeric key 3 on each instrumented copy. Returning nil in N gave a nil arithmetic error. Returning false in F changed the reported operand to boolean in all five comparisons. The same `GetBuildLocation` frame at `aiutilities.lua` line 3526 followed each lookup. The two cases without targets had no substitution, miss or corresponding error.

## The first guard failed

The [original protocol](method.md) admitted two ordinary readers (O) and both forwarding controls (T). The first shape reader (S on EE02-00) expected a fresh pair to have a nil visible metatable. That check failed at tick zero before the test handler was installed. No success marker or target appeared. The reader exited zero with zero reported mismatches and an end at beat 31. All 34 retained states differed from ordinary playback starting at beat 0. Only the first of five checks remained and it matched. All 5,334 registrations remained in order. No archetype was selected.

The first attempt stopped after four admissions and one refusal, leaving 31 trials unread. No lookup or operand prediction was scored. The [attempts](attempts.tsv) and [stage receipts](stages.tsv) identify both sealed plans, their protocol hashes and the remaining schedule at each closure.

## A fresh control and six comparisons

The [amendment](default.md) repeated O and T. All 24 subsequent readers passed a tick-zero probe before the first binding phase. Two distinct fresh tables shared the same visible default. Its four checked fields were absent. A test handler observed exactly one missing key 3. Present keys bypassed it, the peer kept the default, and raw access and enumeration still found only the original pair.

Each group ran O, T, S, C, N and F in order. S checked the original and passed it through. C supplied a distinct plain copy. N and F bound handlers to fresh copies. Each original and unbound copy exposed the checked default and just keys 1 and 2, valued 0 and −1. The original still showed the default after binding. The observer retained the original return before each handoff.

| Group | Case | Army / home | Tick / call | Key 3 misses N / F | Operand N → F |
| --- | --- | --- | --- | --- | --- |
| Pilot | EE02-00 | 2 / 2 | 131 / 2108 | 1 / 1 | nil → boolean |
| Pilot | R-00 | — | — | 0 / 0 | — |
| Held | EE02-S | — | — | 0 / 0 | — |
| Held | R-S | 6 / 2 | 131 / 2108 | 1 / 1 | nil → boolean |
| Held | EE16-00 | 5 / 5 | 127 / 2108 | 1 / 1 | nil → boolean |
| Held | U-00 | 5 / 5 | 127 / 3051 | 1 / 1 | nil → boolean |
| Held | U-00 | 2 / 2 | 131 / 3054 | 1 / 1 | nil → boolean |

The [target lines](targets.tsv) are one-based. N and F share the return, shape, pass, miss and fault positions. The lookup tick matched the original return tick. The warning immediately followed in log order. T has its own fault positions, and S and C share the plain positions. No other key missed. In the [case counts](cases.tsv), the F receipt field `changedType` is true even for an empty operand list. R-00 and EE02-S each contribute zero changes.

## What stayed the same

All 36 amended [readers](readers.tsv) reproduced the original recordings' checks, delivery positions, archetypes, registrations and complete histories. The 8,850 states include beats 0 through 233 and every later state, 11 per EE02-00 reader and 12 per other reader. All 180 checks matched. Every forwarding reader repeated its fixed T129 sequence, 138,470 calls across 30 readers, with none after beat 233. The two build warnings per target retained their order. Only the predicted operand types changed in the diagnostic comparison. The N/F comparison accounts for arm labels, reply types, the corresponding operand text and the per-reader profile location.

The [metadata counts](metadata.tsv) give each varying member an anonymous ID. Source and fixed denote T128 and T129. First O and T denote the original attempt. The six final columns cover the amendment. Across adjacent amended arms, 13 counts changed between one and two on four existing members. Three changes occurred from N to F. Access membership and data operation counts were stable throughout admitted comparisons. The refused reader stopped early and lacked 19 distinct read operations present in O, including all four commander models.

## Evidence limits

An independent recount checked both plan seals, 15 stage receipts, 41 trial receipts, 205 distinct input files and the retained recordings against T128 and T129. It compared recorded tool digests to published pins. The [synthetic checks](refusals.tsv) rejected 50 invalid variants under the original protocol and 71 under the amendment. Six contrary outcomes stayed distinguishable in each suite. The public tests reconstruct the admitted state and check hashes from the earlier tables and check the screened counts. They cannot rerun the private observations.

The paired changes support a link between the lookup and the reported operand on these measured paths. A protected metatable could present the same visible default. Calls identify armies. The warnings carry no army or independent tick. Aliases, copies and other missing fields remain possible. The experiment establishes neither a usable third coordinate nor a gameplay repair.
