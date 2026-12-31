# T598 · Installed sim-118 hover and activation comparison

Build [sim-118](../../../reproduction/sim-118.md). Use the
[paired runner](../../../../tools/differential/README.md) and the
[T591 cases](../T591/README.md) with the ten base recordings from
[T595](../T595/README.md) and two from [T597](../T597/README.md).
Check the provider identity at each launch. Keep both arms of each
pair together. No override is present in any of the 236 batches.

## First differences and recovery

The [earlier URL0402 lock](../T597/README.md) affected entity
`10100027` at ticks 656 to 659. In each arm the four unequal
states, views and ordered entries now match. Activation slot 33
controls the aim point. Slot 27 first affected the probe's forward
X at tick 642. The corrected action recovers all 38 unequal markers
in this probe, including 31 point observations.

The [first four hover reads](first.tsv) affected UAL0205 slots
7, 12 and 15. The earliest is slot 15 at script tick 11 in
variant 4. Correcting the parents recovers all ten unequal events,
including five point observations. All ordinary UAL0205 trials
already matched live. The cases cover the above-water branch.
They cannot establish when the submerged branch draws a lifetime.

Each of the [twelve new trials](attachments.tsv) had an
[observed read](attachments-loads.tsv) of one changed file. All
6,412 states, 140 checks, 141,152 entries and 6,517 markers now
match through the limits. The [127 requested observations](exercises.tsv)
all occurred. Of these, 104 concern UAL0205 and 13 concern URL0402.

## Coverage and open work

All [1,874 recordings](recordings.tsv) in 937 pairs agree through
their limits. The [comparison](comparison.tsv) covers 914,718
states and views, 20,016 checks, 11,743,136 entries and 6,574,115
markers. Eleven scheduled reports are absent from the recordings.
No ordinary state or ordered comparison regressed. The separate
[transport checks](verified-totals.json) cover 69 ordinary and 20
observed trials with 4,385 poses and 72 births. The shared
[XRL0302 error](quarantine.tsv) remains outside the passing set.

Across [675 registered IDs](operations.tsv) the ledger counts
2,373 matched operations, 100 blocked and 3,660 untested. It has
observations for 605 IDs. The [298 structural candidates](sim-118.json)
group into 251 first differences. The three resolved paths belong
to UAL0205. The 112 observed nonexact action paths still need
consumer evidence.

## Shutdown samples

Only 23 recordings meet every strict check. Live comparisons
exclude post-limit samples, where 12,913 view rows and 100,421
entry rows differ. The [six changed strict verdicts](changes.tsv)
split evenly between improvements and losses. The [three losses](tails.tsv)
are surplus views and entries after the cap.

[Repeat both arms](tail-repeat.tsv) of all six pairs. Every live
sample and marker still agrees. Two improvements and two losses
reproduce. The cargo improvement disappears and the UEL0106
loss recovers. None of the twelve cases loaded a changed file.
The cause of the variable shutdown lengths remains unresolved.
