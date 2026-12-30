# T483 · Installed shipyard release controls

Run the [paired comparisons](../../../../tools/differential/README.md)
on the [sim-104 installation](../../../reproduction/sim-104.md)
without an overlay. Replay all 1,418 [T477 recordings](../T477/recordings.tsv)
and the 44 ordinary installation rows in [T481](../T481/trials.tsv).
Use each script and recording digest in [recordings.tsv](recordings.tsv).
Retain each observation variant separately. Both prior and current
results must have the same input identities and comparison horizon.

## Live intervals

All 1,462 recordings in 731 pairs agree on 655,482 states and views,
14,436 computed checks, 8,632,168 ordered entries and 4,325,352 script
markers. Seven scheduled source reports are missing. All ordinary
and observed pairs agree on their common live behavior.

The only [ordered recoveries](first.tsv) are the two engineer probes.
After shipyard release, UAL0309 first differed at script tick 14 on
X and UEL0309 at 135 on Y. The installed controls resolve 436 and
138 point readings respectively. All eight factory recordings already
matched on states and computed checks. All 36 coastal recordings
retain live and ordered agreement.

## Full reader comparison

Twenty-two recordings pass through both reader tails. Nineteen
retain strict agreement, three regain it and sixteen lose it.
Each [new loss](tails.tsv) starts after the requested cap with
an extra or missing view and entry. Keep these in the strict result.
The [case changes](changes.tsv) and [group totals](comparison.tsv)
separate post-cap results from live simulation changes.
Across all tails, 10,148 view rows and 78,872 entry rows differ.
One of the 23 equal tails belongs to a recording missing a report.

## Roster coverage

The [operation table](operations.tsv) tracks 675 registered IDs.
The [machine-readable report](sim-104.json) records 596 exercised
IDs and 2,138 matched operations. It also retains 100 blocked and
3,895 untested operations. The structural screen has 487 candidate
paths under 381 first unequal controls. Neither an unobserved operation
nor a structural difference alone establishes a desync.

## Transport

The [69 distinct ordinary recordings](unique-ordinary.tsv) match on
31,809 live states and views, 690 checks, 387,534 ordered entries
and 546 markers. In 55 cases at least one later view or entry differs.
The [20 observed runs](verified-totals.json) agree on 4,385 sampled
poses and 72 births. The first comparison of the landing probes
started before the ordinary histories were available. It failed on
a missing input. Comparing the unchanged captures once both arms
finished found no live observer effect.
