# T91 timing evidence

**The first difference follows the split. The group choice also
changed when reclaim work began on the reserved site.** Eight
recordings, 83 playbacks and 94 paired comparisons cover the
[authored timing test](method.md), including the [first rejection](boundary.md).
A changed state at 113 passed between checks. Conversely, on the
child-only reclaim trial a later check differed with equal state
and view at the check beat. Compare the streams independently.

## Move the event

The intact group and single child agreed across all common rows.
Only the group was read in the first control and only the first
child type in the second. An unused substitution cannot show a model
effect. At both D headings and in each active arm, moving damage from
tick 100 to 113 moved the only unequal state and army 0 packet from
beat 100 to 113. The five unequal entries were prop updates in lane
`e2`. Deletion and all five creations agreed. Inventory order matched
the T08 sequence at the first complete sample. All 151 script samples
matched across arms within each scene. No work or payment occurred.

Each active reader at 100 reported one expected mismatch and exited
with status 1. At 113, all checks matched. Comparing the same arm
across the two times changed states and packets only at 100 and 113.
Inventory and offers differed at ticks 100 through 112. Each timing
had a separate recording and scenario identity. Each treatment
comparison reused a single recording. The result rejects a fixed
update at 100. The intervention still couples damage and splitting.

## Reserved family

A quiet split of fourteen children at 113 changed just that state
and packet in each active arm. All scheduled checks matched.
With orders at 133 each arm made fourteen requests. Movement began
at 134. The table uses only beats 0 through 360. Each reader has its
own later samples.

| Selected models | First work | First and last removal | Unequal states | Unequal checks |
| --- | ---: | --- | ---: | --- |
| Reference or empty | 218 | 220 to 259 | 0 | None |
| Group | 224 | 226 to 265 | 226 | 150, 200, 250, 300, 350 |
| Children | 218 | 220 to 259 | 1 | 250 |
| Both | 224 | 226 to 265 | 226 | 150, 200, 250, 300, 350 |

Group selection delayed all fourteen removals by six ticks. In each
of five arms, every erasure coincided with one loss from inventory.
Both credits followed one tick later and there were no other payments.
All ended with cumulative mass 20.0000019 and energy 160.000015 at
the reported precision. The child-only arm matched the script samples
throughout but its beat 250 check differed. A removal occurred on that
beat. Whether changing that removal time also moves the check difference
is open. Do not infer a cause from coincidence.

The independent verifier originally omitted erasure, inventory and
credit arrays from its reconstructed summary and rejected the first
queue receipt. Recomputing each array from the retained rows matched
all five receipts, including both resources. No simulation was rerun.

## Original rejection

The first clean empty reader produced 174 views. Its clean and observed
reference readers each produced 173. All 173 states, four checks,
5,334 registrations, 173 shared packets and 663 shared entries matched.
The extra packet at beat 173 had four entries. The first protocol
rejected that run. It had no observed empty reader.

The revised comparison used the same recording. Reference lengths
became 177 and 181, and empty lengths were 174 and 173. All common
rows agreed across these seven readers. The mount alone cannot fix
the packet count. The reason for the extra views remains open.

## Read the tables

* [Recordings](recordings.tsv) identifies each forced recording and
  the declared inputs. Report positions count prior unit advances,
  independent of the referenced check beats. Each recorded advance
  selected silent sources 0, 1, then 2. Only source 2 issued reports.
* [Readings](readings.tsv) counts all reader rows, including shutdown.
  `reads` uses the group then distinct children in T08 first-occurrence
  order. R denotes a reference read, G a generated read and a dash no read.
* [Windows](windows.tsv) joins paired readers. A shared view count of N
  covers beats 0 through N minus one. The first unmatched beat is N
  when either extra count is positive. Count each unmatched packet and
  entry on its own side. The reference rows compare the clean reference
  to each clean reader, including itself. The observer rows compare clean
  to observed. External rows compare v1 and v2 on the retained recording.
  Shared means present on both sides. See the timing table for differences.
* [Timing](timing.tsv) compares each arm with its reference. States,
  checks, packets and the army digest list unequal beats, including shared
  tails. Lane triples give type, first beat and number of unequal entries.
  Inventory, offers, actions, payment and stores list unequal script ticks.
  A dash means no difference or no applicable event. Created counts
  split children. Order tick records the successful script order marker.
  Left, mass, energy and stores are final values. [Removals](removals.tsv)
  contains rows only for a completed queue.

Run `node --test timing.test.mjs` here to check the joins and negative
controls. The portable tests verify aggregate consistency. The private
check read the closed recordings and scalar diagnostics. It checked
tool, script and product identities through receipts and compared disk
operations with expected reads. It did not reopen installed inputs or
independently observe child types by public ID. The order match depends
on the script marker. All readers shared the existing preference fault.
There was no natural ending, standalone test, service session or
independent peer.
