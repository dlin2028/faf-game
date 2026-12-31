# T542 · Installed rider transforms

Use the verified [sim-113 installation](../../../reproduction/sim-113.md)
without overlays. Follow the [differential procedure](../../../../tools/differential/README.md).
Retain the [1,768 T524 recordings](../T524/README.md) and add all
eight clean [T540 pairs](../T540/README.md). Check the script and
native recording identities and both installation pins. Run the
XRL0302 pair separately in the diagnostic mode.

## What changed

For each of the [16 additional recordings](cargo.tsv), position and
forward observations now agree through beat 500. Seven probes
[recover 2,652 markers](changes.tsv). The first measured differences
were at script tick 265 for XRL0305 and XSL0101 and at 266 for
XSL0305. The earlier live states and random draws already agreed.
The installed comparisons cover 8,016 states and views, 176 checks,
73,138 entries, 35,626 markers and 301 helper draws. The XSL0101
group 406 control and its retained fold 409 still agree.

The two [XRL0302 diagnostic runs](quarantine.tsv) reproduce the
reference error when a discarded object is enabled. Rest and fold
alone left discrepancies on slots 1–9 during motion at ticks 16–27.
The installed walk restores those observations. Both diagnostic
runs agree through beat 500 on 1,002 live states and views, 22
checks, 9,666 entries and 5,536 markers including 49 helper draws.
The normalized fault signatures and surrounding events match. The
error remains, so these runs are excluded from the suite.

## Regression coverage

All [1,784 recordings](recordings.tsv) in 206 batches match through
their caps. The [comparison](comparison.tsv) covers 835,628 states
and views, 18,348 computed checks, 11,017,278 ordered entries and
6,209,410 markers. Ten scheduled reports are absent from native
sources. The [separate transport suite](verified-totals.json)
retains all 69 ordinary recordings and 20 instrumented runs,
including 4,385 pose observations and 72 projectile births.

The [operation inventory](operations.tsv) has observations for
605 of 675 IDs. Of 6,133 applicable operations, 2,314 match, 100
are blocked and 3,719 remain untested. The [structural comparison](sim-113.json)
groups 357 paths into 301 first differences. Ten models loaded
in T246 account for 18 groups. There are 119 observed action paths
with structural differences. A read alone does not establish a
difference in simulation.

## Shutdown

Twenty-six recordings pass every strict condition. Twenty-seven
have matching tails. All state and check tails agree. Beyond
the caps, 12,282 view rows and 96,289 ordered entries differ.
Four previously matched live comparisons gained strict agreement.
No strict matches were lost. [T524 repeats](../T524/tail-repeat.tsv)
show that the length of the shutdown interval can vary on the
same build. No causal claim is made for these four changes.
