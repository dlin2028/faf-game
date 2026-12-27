# T108. The first erasure came six beats late

The [plan](plan.json) required the first child erasure at beat 226.
The clean reader for E found none there. The [method](method.md)
stopped the study before the first observed reader. The other nine
readers stayed unopened.

An independent check of the same clean packets found all 14 erasures.
Each came six beats after its predicted beat.

| Erasure | First | Seventh | Ninth | Last |
| --- | ---: | ---: | ---: | ---: |
| Predicted beat | 226 | 244 | 250 | 265 |
| Recorded beat | 232 | 250 | 256 | 271 |

Beat 250 caught the seventh erasure. The clean script queried inventory
at tick 133. It recorded no inventory samples at removal, so the reader
cannot identify the erased child's type. Movement, work, offers,
payment and the effect of a model edit remain untested.

## What the clean reader established

The [script](queue.lua) specified the worker at [105, 16, 136] and
the group at [105, 16, 153]. The markers confirm completed calls at
ticks 10, 92, 113 and 133, including 14 reclaim requests. They give
no measured positions. The last marker was at 360.

The army 0 packets show a parent birth at 92 and deletion at 113.
At 113 each of 14 new keys has one creation and one update. Each
key has exactly one later erasure. The [record](evidence.json)
retains the complete schedule without the keys.

E read each of the four installed models once. All 5,334 registrations,
361 live states and eight checks matched their controls. The reader
exited 0. Its 374 states span beats 0 through 373. The 377 packets
contain 1,489 entries, including six in the three later packets.

## The two recordings

The [first attempt](pairs.md) stopped on a signed zero in the
comparison count before any reader ran. The new attempt kept the
inputs and added the three pair controls. The two private plans
list 32 and 35 synthetic refusals respectively.

Both servers stopped by request at 360. Each process reported seven
warnings, including the preferences fault. The two servers wrote
identical state and check files. Each recording selected sources
0, 1 and 2 in order before each Advance. Only source 2 advanced or
reported. All eight stored payloads matched their live checks by beat.
The report for 250 followed 252 advances in the first recording
and 255 in the second. Neither position dates an erasure.

The [portable tests](findings.test.mjs) check the public counts,
report positions and rejection against the original plan.
