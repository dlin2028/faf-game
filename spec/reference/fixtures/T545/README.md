# T545 · Sinking rider decisions

Use the unmodified [sim-114 build](../../../reproduction/sim-114.md)
with the [differential suite](../../../../tools/differential/README.md).
Compare the 1,784 [earlier recordings](../T542/README.md) and the
16 new [ordinary and probe pairs](../T544/README.md) under identical
inputs. Require the engine, installation, request and recording
identities for each run. The six models change only local transforms
and the measured URL0111 binding. No runtime workaround is required.

## Earliest live correction

UEC0001 and URC0001 selected slot 2 on opposite sides of the water
surface on sim-113 and the reference. The [branch observations](../T544/first-branch.tsv)
put the first unequal helper call at tick 275 for UEC0001 and 268
for URC0001. The first unequal state followed at beat 276 on both
ordinary runs and both probes. Their first unequal check was at 300.
The isolated UEC0001 change corrected those states and left a later
slot 1 error. Keep the [isolation evidence](../T544/trials.tsv).

The installed [32 recordings](cargo.tsv) now agree through beat 500
on 16,032 states and views, 352 computed checks, 153,128 entries,
38,351 markers and 746 helper calls. The four-scout UAL0111 probe
has no stored report at beat 500. Four live runs and 18 ordered
comparisons [recovered](changes.tsv). That covers 900 states,
20 checks, 900 views, 2,256 entry rows across 900 affected ticks
and 16,357 markers. Sixteen probes first show a changed point at
script tick 5. The two ordinary traces first differ in disappearance
time on the previous installation. The separate [XRL0302 pair](quarantine.tsv)
reproduces the activation error on both providers and stays outside
the clean totals.

## Regression results

All [1,816 recordings](recordings.tsv) in 222 batches agree through
their caps. The [comparison](comparison.tsv) covers 851,660 states
and views, 18,700 computed checks, 11,170,406 ordered entries and
6,247,761 markers. Eleven stored reports are absent. The
[transport tests](verified-totals.json) retain 69 ordinary and
20 instrumented runs, 4,385 poses and 72 projectile births.

The [operation inventory](operations.tsv) records 2,321 matching
operations across 605 IDs. Of 6,133 applicable operations on 675 IDs,
100 are blocked and 3,712 untested. The [structural inventory](sim-114.json)
now groups 341 candidate paths into 285 first differences, down from
357 and 301. Ten T246 models account for 18 groups. The 119 observed
action paths with differences remain leads.

## Shutdown differences

Twenty-three recordings pass every strict check and 24 have exact
tails. Four previously strict runs lost agreement only after the
cap and one gained it. All state and check tails agree. The full
sweep counts 12,485 unequal view rows and 95,920 unequal entry rows
after the measured intervals. Preserve each [strict loss](tails.tsv).

Repeat both arms of the four affected setups on the identical
installation. All [eight repeats](tail-repeat.tsv) still agree on
live states and ordered observations. None loaded a model from this
change. XES0102 ordinary regained strict agreement and XRB2309
ordinary lost it on repetition. The primary totals above retain
the first observations. No cause is assigned to the changing
shutdown lengths.
