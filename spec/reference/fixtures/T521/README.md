# T521 · URL0106 and XAL0305 after carrier loss

Use the [installed sim-111 provider](../../../reproduction/sim-111.md)
with no diagnostic layer. Start with the [1,738 earlier runs](../T517/README.md)
and both scripts from each of the [11 T519 pairs](../T519/README.md).
Use the [rerun and delta procedure](../../../../tools/differential/README.md).
Match each row by script and native replay digest. After a disk
space interruption, repeat the 42 unfinished runs in fresh directories.
Count each completed recording once.

## What changed

All [1,760 runs](recordings.tsv) in 194 batches agree through their
caps. The 880 pairs cover 823,604 live states and views, 18,084
computed checks, 10,906,492 ordered entries and 6,160,770 markers.
Ten scheduled reports are absent from the source recordings.
The [comparison](comparison.tsv) shows no live or marker regressions.

[Eight live failures and eight marker failures](changes.tsv)
affected nine different runs. The earliest [observed difference](first.tsv)
was XAL0305 control X at script tick 37. The first state loss
was at beat 272. On XAL0305 with one preceding scout, the ordinary
script retained the right markers despite the state loss.
With three scouts the probe lost markers while states agreed.
T519 required both conditions in its ordered column. Here the
marker column is independent and uses the recorded marker counts.

The [22 carrier runs](cargo.tsv) resolve 1,622 states and views,
32 checks, 2,034 entries, 8,087 markers and 77 point comparisons.
The probes cover 549 helper draws. The separate transport suite
keeps [69 ordinary recordings](unique-ordinary.tsv) and
[20 observed runs](verified-totals.json) aligned, including
4,385 poses and 72 launches.

## Limits

Of 26 earlier strict passes, 22 remain and one other case gains
strict agreement. The [four losses](tails.tsv) first differ in
post-cap row presence. Shutdown differs on 12,093 view rows
and 95,466 entries. State and check streams match through
shutdown. Of 24 exact tails, 23 pass all strict conditions.

The [roster](operations.tsv) covers 605 of 675 IDs with tested
operations. Of 6,133 applicable operations, 2,311 agree, 100 are
blocked and 3,722 remain untested. The [audit](sim-111.json)
groups 364 structural candidates into 305 first differences.
T246 loaded ten models with 18 groups. There are 124 observed
action paths with channel differences. These are test leads.
The [subsequent XSL0304 trials](../T523/README.md) are outside
these totals.
