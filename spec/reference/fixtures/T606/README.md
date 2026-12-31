# T606 · Installed sim-119 transport takeoff

Build [sim-119](../../../reproduction/sim-119.md) twice with
independent output directories. Use the [paired runner](../../../../tools/differential/README.md)
and pin the installed manifest for each read. Reuse all
[T598 recordings](../T598/README.md), the eight [T604 transport
runs](../T604/README.md) and 22 [T605 construction runs](../T605/README.md).
Preserve the native commands, settings, caps and each paired
reference manifest. No intervention files are mounted in these 239
batches. Keep all original input files and raw captures private.

## Recovery

In both 11-scout recordings, the separation at beat 179 and the
first failed check at 200 are gone. The carrier loss now consumes
the same random draw at the waterline. The original error involved
slot 38 and the takeoff contribution at its ancestor 23. The earlier
[probe discrepancy](first.tsv) at 102 is on slot 1. It is a useful
warning for the action, without establishing the cause of the
state error.

All eight transport recordings [read the changed action](attachments-loads.tsv).
Compared with sim-118 the installed build restores 478 live states,
ten checks, 478 views and 760 ordered entries across the two
affected runs. The four transport probes recover [1,873 ordered
markers](attachments.tsv). The 22 construction runs remain aligned.

## Scope

The [1,904 native recordings](recordings.tsv) form 952 pairs. The
[comparison](comparison.tsv) covers 926,668 states and views,
20,280 checks, 12,008,674 ordered entries and 6,754,356 markers.
All agree through their limits. Eleven scheduled reports are absent
from the recordings. No ordinary state or ordered comparison
regresses. The separate [transport comparison](verified-totals.json)
retains all 69 ordinary runs and 20 probes with 4,385 poses and
72 births. The shared [XRL0302 fault](quarantine.tsv) stays outside
the passing set.

The [405 requested observations](exercises.tsv) in the new recordings
include 396 witnessed matches. All eight UAL0303 detachment requests
and one isolated UEL0301 engineer work request remain unobserved.
Across [675 registered IDs](operations.tsv), 2,415 operations match,
100 remain blocked and 3,618 remain untested. Observations cover 605
IDs. The [298 structural candidates](sim-119.json) group into 251
first differences. There are still 112 observed nonexact action paths.

## Shutdown

Twenty-three recordings satisfy every strict check. After the
comparison limits 13,185 view rows and 106,099 entry rows differ.
The [four changed strict verdicts](changes.tsv) split evenly between
improvements and losses. [Repeat both arms](tail-repeat.tsv) of
each pair. All live behavior and ordered markers still agree.
Both [losses](tails.tsv) repeat. XSB2205 has one surplus view and
ten entries. UAL0111 has two surplus views and eight entries. Only
the UAL0111 pair reads the changed takeoff file. The UEL0106
improvement repeats. The UEL0001 gain does not. The cause of the
shutdown variation remains open.
