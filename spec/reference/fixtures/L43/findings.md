# L43. One unchanged replay produced different winners

Three of the five [recordings](recordings.tsv) matched across the
selected local installations. Outer Beacon ended 13,396 beats earlier
on sim-34 and changed winners. Both Kestrel Reach readers ran out
of recorded commands without a confirmed game end.

| Recording | First reader | Second reader | Last common beat | Exit | Observation |
| --- | --- | --- | ---: | ---: | --- |
| [W32](../L41/writers.tsv) | Local sim-32 | Local sim-34 | 2,383 | 0 | Army 2 won. All 48 reports matched. |
| [a016 host](../L39/pairs.tsv) | Local sim-32 | Local sim-34 | 311 | 0 | Army 1 won. Both sources matched all seven checks. |
| [A16 production](../T112/recordings.tsv) | Historical sim-34 | Local sim-34 | 4,123 | 0 | Army 1 won. All 83 reports matched. |
| [A29](../T110/a29-inputs.tsv) | Historical sim-33 | Historical sim-34 | 36,031 | 2 | Army 4 won on sim-33. Armies 1, 3, 5 and 7 won on sim-34. |
| [A01-8-00](partial.md) | Historical sim-34 | Local sim-34 | 84 | 1 | Both readers stopped with all eight results unknown. |

The last common beat excludes the two later rows per reader.
For A01-8-00 it means the last recorded Advance. Each recording
closed on an Advance. The [method](method.md) identifies the
manifests for each build and launcher.

## What differed on Outer Beacon

The two readers agreed through state 21,517. Every state from
21,518 through 36,031 differed, for 14,514 unequal rows out of
36,032 common rows. Of 721 common checks, 431 agreed. The other
290 differed from 21,550 through 36,000. The first values match
the [earlier comparison](../T110/a29-differences.tsv).

The sim-33 reader reached beat 49,427. Its 989 computed checks
matched all stored reports. The sim-34 reader exited 1 with 290
native mismatches. Each printed beat and both digests agreed with
the corresponding log warning and the independent payload comparison.
Of these reports, 17 arrived on beat and 273 arrived later.
Each lane flag followed the recorded delivery position by one beat.
The first flag was at 21,552 and the last at 36,006.

The remaining 268 reports referenced beats after the shorter end,
starting at 36,050. The shorter reader had no computed check for
those beats. All eight [result times](events.tsv) changed. The
sim-34 reader issued four victories in order at 36,001. These
measurements establish a replay difference. They do not explain
why the simulation diverged.

## What matched

The three matches included every state through the first end,
both later rows, every scheduled check, the ordered army results
and both end markers. W32 and a016 delivered every report at
the referenced beat. A16 delivered 12 at the referenced beat
and 71 later, with a maximum delay of 13 Advances. A report
position alone cannot show whether the decoder applied it.

The [stopped pilot](../T118/plan.md) produced 85 matching states
through beat 84 and two more at 85 and 86. The two reports
referenced beats 0 and 50 after 0 and 64 Advances respectively.
Both payloads matched. Neither reader observed an end marker
or a result. Both native processes exited zero. The comparison
remained incomplete.

## Three versions of the comparison

The [13 pairs](pairs.tsv) preserve all 26 [reader runs](readers.tsv).
A, B and C identify versions of the comparison program. The reader
and game version stayed fixed.

* [A](partial.md) ran only W32, a016 and A16. Synthetic tests
  exposed lost differences when a later row was missing. A also
  skipped comparisons on stopped inputs.
* [B](diagnostics.md) repeated the three matches and added A29
  and the stopped control. B called the later A29 states different
  and the later checks equal. The two state intervals were
  49,428 through 49,429 and 36,032 through 36,033. No later
  states shared a beat, and neither interval contained a scheduled
  check. B also omitted the affected beat for a changed stopped
  report on the console and could accept contradictory diagnostics.
* C repeated all five pairs under seal
  `b2bd1a9d702d9935f090a81f8a729ea5a46823be3329154f0b7e2d3965021a32`.
  C recorded both A29 tail comparisons as unknown and identified
  the first failing stored report at 21,550. The pair exits stayed
  0, 0, 0, 2 and 1 in order.

For each repeated reading, the [state, check, lane and Sync files](streams.tsv)
matched byte for byte. Report positions, outcomes, native errors
and warning category order also agreed. All readers registered the
same 5,334 entries in order. The set of operations and paths stayed
the same for each reading across versions. C's first A29 reader
made one more mesh read and two more projectile reads than B's.
The other count changes involved metadata queries.

## Independent checks and limits

A separate offline parser decoded the recordings and framed Sync
values in wire order. It checked the launch records, actual reads,
registrations, native verdicts, reports and outcomes. It hashed
the measurements before opening the comparison receipts. The
first W32 recount expected an explicit check period. The recorded
launch used the default. The measured grid confirmed a step of
50 before the recount accepted the run.

The first B recount treated `complete` as evidence availability.
Both A29 readers had complete outcome and sample records, but
the shorter reader failed report coverage. The receipt marks the
comparison incomplete and retains exit 2. The stopped receipt
uses null for unavailable outcomes. Its issue text names the
absent end and all missing armies. In separate in-memory checks,
changing stopped state 37 or only the report at 50 made the
independent comparison detect that exact beat.

In the tables, a dash means no observed value or no field in
that program version. `states` and `checks` in the pairs table
count common beats through the earlier boundary. Reader totals
include later rows. `tailEvidence` compares later values only
on common beats under the [corrected rule](diagnostics.md).
`firstFailure` appears only in C. `reportPass` requires a
verified end. `both` groups identical histories for the two
readers. Event ordinals start at one within each history.

The positions hash covers source, referenced beat and prior
Advances in recording order. The event hash covers beat, army
and full result text in wire order. Both use UTF-8, tabs between
fields and LF after each row without a header. The warning hash
uses one [category](../T79/attribution.md) per line, including
startup. The access set hash follows [T110](../T110/a29.md).

Run `node --test spec/reference/fixtures/L43/evidence.test.mjs`
from the project root to check the screened tables against the
published inputs. The tests cannot replay private files. These
local observations cover five recordings on authored fields.
They cannot establish live state agreement, service admission
or replay exchange with an ordinary FAF peer.
