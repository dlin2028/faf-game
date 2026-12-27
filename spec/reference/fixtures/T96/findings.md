# T96 · Cargo follows a moving attachment to the last measured bit

Four local server recordings and four native playbacks used the
[recipe](METHOD.md), the sim-32 development control and its nine
unfiltered FAF 3840 packages. The owner, cargo, field and motion were
independent experiments. The original game directory supplied no
inputs to these tests. This diagnostic is subject to the
[existing provenance limits](../../rights.md).

## Observations

Each side reported 98 events in the specified order. Both roles agreed
on the identities, joint samples and cargo positions. The owner stayed
at (104,16,80). Let u = 2⁻¹⁷ world units. The first two X samples below
use the attached cargo. The last sample follows detachment.

| Input | X at 9 | X at 10 | X at 13 | First changed state, packet, entry vs base | Changed beats in each comparison |
| --- | --- | --- | --- | --- | --- |
| base | 95 | 93 | 93 | Reference | — |
| spare | 95 | 93 | 93 | None | 0 |
| load | 93 | 89 | 89 | 8, 8, 8 | 25 |
| fine, held | 95 | 93 − u | 93 − u | 9, 9, 9 | 24 |

At 9 the fine case rounded to the base position. At 10 the reported
decimal was 92.9999924. That value survived release. Through beat 32
the only changed ordered entries were entity updates to the parcel.
The moving sibling changed its own points without changing any of
these three recorded sequences. The control rules out the idea that
every measured joint difference must change the simulation digest.

A changed beat here means the server state or a reader packet with
that index. The first changed packet preceded the corresponding
script sample by one beat. This experiment cannot distinguish the
reader's indexing convention from actual sample scheduling. It does
not show that the engine anticipates a future position.

## Verification and rejected readings

* Each pair matched all 33 live states and its only scheduled check
  at 0. The native recording carried that check. Every reader had
  three additional states and four additional packets after the
  compared interval. A check at 0 cannot test a change at beat 8.
* All eight logs had seven warnings and a single pre-begin
  `SessionInit/GetPreference` fault. Evaluation without an external
  control rejected every one. Each exception matched the unrelated
  same-role, same-kit startup control. Keep this fault open.
* Each reader consumed both test meshes and the clip. The registry
  had 5,344 entries including the ten additions. Removing those
  ten restored the exact prior sequence. Each input closure had
  13 files and its own receipt. A launcher initially expected 14
  plus a receipt and stopped before starting either process.
* The initial reader rejected load for the wrong update marker.
  See the [reader correction](reader.md). On the unrelated T95
  level actor the birth event assigned ID 1. Its entries included
  both `u` and `e` at 5. Only `e` persisted of those two at 6, 7
  and 8. T11 independently establishes the meaning. A corrected
  reader and a separate raw column comparison agreed on the same
  three earlier recordings. The held prediction of 9 in each
  comparison was fixed before generating fine. No observation,
  stimulus, time or tolerance changed.
* The second comparison recovered both IDs from the birth records,
  checked every lane count against the packet, then compared ordered
  keys and payload digests. Both comparisons recovered the same first
  differences and the same changed entity through the last live beat.

Use the [run procedure](RUN.md) and [offline tests](offline.test.mjs)
to reproduce the study. A fresh consumer attached to plain should
inherit one additional negative step and keep it after release.
A change in the owner's samples would confound that test. No
prediction about an original model's structure follows from this
fixture.
