# T125. The ship name alone did not reproduce the full match

Keeping the new name at slot 32 and restoring the older physical record
changed the winning armies with either choice at slot 38. When slot 38
also had its new joint, the winning team changed from 2 to 3.
The same test at slot 38 changed live states and checks temporarily.
The predicted winners and end times still held.

The [method](method.md) tests the authored URS0201 with both older
aircraft. Read slot 32 first and slot 38 second. B and J use the
whole older and newer joints. P changes just the physical record.
N changes just the name. We predicted P would follow B and N would
follow J, with the other slot held fixed. BB, JB, BJ and JJ reuse
the [T117 games](../T117/findings.md#separating-the-ship-joints)
B, C, H and S in that order.

## Which games reproduced the control

All four physical changes under the older name reproduced
the control throughout. None of the four name changes on the older record
reproduced the whole game. Counts below compare [live states
and checks](match-windows.tsv) through the earlier end. Terminal
agreement requires the same end, result strings, order and times,
build counts, winning team and winning armies.

| Trial | Control | End | Team | Winning armies | Unequal states | Unequal checks | Terminal agreement |
| --- | --- | ---: | ---: | --- | ---: | ---: | --- |
| PB | BB | 49,427 | 3 | 4 | 0 | 0 | Yes |
| NB | JB | 44,167 | 2 | 3, 5 | 22,650 | 453 | No |
| BP | BB | 49,427 | 3 | 4 | 0 | 0 | Yes |
| BN | BJ | 47,027 | 3 | 4 | 12 | 1 | Yes |
| PJ | BJ | 47,027 | 3 | 4 | 0 | 0 | Yes |
| NJ | JJ | 33,583 | 3 | 4, 6 | 12,066 | 241 | No |
| JP | JB | 45,211 | 2 | 1, 3, 5, 7 | 0 | 0 | Yes |
| JN | JJ | 36,031 | 2 | 1, 3, 5, 7 | 133 | 3 | Yes |

## Slot 32 changed who won

NB and NJ both first differed from their controls at state 21,518
and check 21,550. Both remained unequal through the shared interval.
Each changed 83 states and two checks by 21,600, then 5,483 states
and 110 checks by 27,000. All eight result times and all eight build
counts changed in each comparison.

NB ended 1,044 beats before JB. Both retained team 2, but armies
1 and 7 lost in NB. NJ ended 2,448 beats before JJ. Armies 4 and 6
won for team 3 in NJ. Armies 1, 3, 5 and 7 won for team 2 in JJ.

## Slot 38 returned to equality

BN matched BJ through 21,600. States 25,500 through 25,511 and check
25,500 differed. States agreed again at 25,512 and checks at 25,550.
All 21,516 remaining states and 430 remaining checks agreed.
Both games ended at 47,027 with army 4 winning. Report 25,500 changed
value and moved from 25,503 prior Advances in BJ to 25,505 in BN.

JN matched JJ through 21,600. They first differed at 26,972. At 27,000
the difference covered 29 states and one check. Their states agreed again
at 27,029, then diverged a second time from 28,793 through 28,868.
The two unequal intervals lasted 57 and 76 beats. Checks differed at
27,000, 28,800 and 28,850. All three reports also changed position.

From 28,869 through 36,031, every state and scheduled check agreed.
Both games ended with armies 1, 3, 5 and 7 winning. As in BN and BJ,
the terminal results, two shutdown states, Sync and lane files matched.
Neither recovery erased the earlier differences.

## What the comparisons measure

Of 24 [pair comparisons](match-pairs.tsv), 4 failed the prediction.
Each failure held the new name fixed and changed the physical record.
All 16 comparisons between different names split as predicted.
At slot 32 the first unequal state was 21,518 and the first unequal
check was 21,550. At slot 38 with 32 old, both measures split at
25,500. With 32 new, they split at 26,972 and 27,000, respectively.
Every such split persisted through the last shared state and check.

Each [window](match-windows.tsv) includes its last beat. Ranges give
the first and last unequal beats of each interval. Returns give equal
beats after a difference. Checks step by 50 from zero. Left and right
state and check counts in the pair table give unmatched live rows.
[Outcome differences](match-outcomes.tsv) list army numbers. Order
compares army and result in sequence. Times compare both event times
and each army's last result time. Shutdown differences align rows
by position after each run's own last live state. The pair table
lists failed tests separately for the first difference, the full
intervals and each part of the terminal comparison.

The [ordered events](match-events.tsv) preserve exact strings and
ties. [Trial rows](match-trials.tsv) give build counts in army order.
BB and JJ retain the [empty historical winner lists](../T117/findings.md#which-games-ended)
in `summaryWinners`. The original summaries looked for `victory`
and missed `victory 10`. The server results and reader events agree.

## Playback and delivery

All 12 games ended before 112,000. None required a
[T120 extension](../T120/method.md). The ordinary A29 runs used
FAF 3840, seed 4165, eight AI seats, speed 10, default command lead
and reader focus −1. Every server and reader exited zero within
21,600 seconds. All readers registered the same 5,334 identifiers
in order. Each passed strict playback and outcome verification.

The independent review counted 529,608 live states and
10,598 checks per role with no playback differences.
Readers added 24 shutdown states and no further checks.
[Stream receipts](match-streams.tsv) include those later digests,
read counts and SHA-256 of closed files. The read order can differ
even on matching live histories, as it did for BB and PB.

All recordings shared the same 3,587-byte setup and selected source
zero once. All 529,700 Advances covered one beat each.
After excluding reports, commands matched through each shared end.
All 10,598 reports matched their own measured checks.
None was missing, extra, duplicated, out of order or mistimed.
Delivery of beat 21,600 followed 21,602 to 21,607 Advances.

The [report comparisons](match-reports.tsv) count changes in position
and value separately. The `both` column counts their intersection.
Suffixes count Advances beyond the earlier live end. Extra counts
use the shorter recording's Advance total. Later reports follow
the shared interval. [Delays](match-delays.tsv) give prior Advances
minus measured beat. The controls use [T117 delays](../T117/delays.tsv).
Every donor comparison moved reports and had a different recording
digest. JP reproduced all of JB's live states, checks and results.
Of their 905 common reports, 791 moved and none changed value. JB
recorded six more Advances.

## Warnings and scope

[Warning totals](match-warnings.tsv) were 4,748 on servers
and 4,770 on readers. Each role recorded 68 failed
selectors. The ordered names agreed within each game. Each older
spare name coincided with two failures for its missing replacement.
The new names had none. Silence alone cannot establish a successful
lookup. The [short attacks](actor-findings.md) retain their own failures. The four
detail columns after `otherWarning` subdivide that count. The order
digest covers category names joined with LF and no final LF.

The [inputs](match-inputs.tsv) identify the sealed installations
and prefixes through 21,600. Two independent predictions agreed on
all twelve ship and manifest identities. The controls retain their
original methods. [SHA-256 receipts](match-receipts.tsv) identify
the match, predictions, run inputs and independent review.
A dash denotes an empty list or an inapplicable value.

The private review checked all six historical pairs and exercised
59 controls. Run
`node --test spec/reference/fixtures/T125/match-evidence.test.mjs`
to check the screened evidence offline. The tests cannot replay
the private games. This case cannot isolate one physical field,
locate an emitter, recover an original pose, predict another map
or establish exchange with an ordinary player.
