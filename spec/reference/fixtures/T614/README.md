# T614 · Installed sim-120 qualification

Use the [sim-120 recipe](../../../reproduction/sim-120.md) and
[paired runner](../../../../tools/differential/README.md).
Replay all [1,904 T606 recordings](../T606/README.md) and 14 more
from [T607](../T607/README.md), [T609](../T609/README.md),
[T610](../T610/README.md), [T611](../T611/README.md) and
[T612](../T612/README.md) in 245 batches. Preserve the pinned writer,
recording, reference reader, settings and limit for each case. Use
the historical installation in its ordinary configuration. No
diagnostic model or action overrides are present.

## Attachment changes

The six [earlier discrepancies](first.tsv) account for 10,000
unequal markers. Both carrier takeoff cases, both walker damage
cases and both commander boarding cases now agree. The [14 new
readings](attachments.tsv) match on all 4,534 states and views,
100 checks, 84,554 ordered entries and 49,900 markers. Twelve runs
[read at least one changed file](attachments-loads.tsv). File
access alone does not establish a particular animation or selector.

Of [233 requested observations](exercises.tsv), 229 match across
19,636 rows. Four UAL0303 detach requests remain unobserved.
The separate [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers. Its 20
probes agree on 4,385 poses and 72 projectile births. Retain both
[shared XRL0302 activation errors](quarantine.tsv) outside this set.

## Full comparison

All [1,918 recordings](recordings.tsv) in 959 pairs agree through
their limits. The [comparison](comparison.tsv) includes 931,202
states and views, 20,380 checks, 12,093,228 ordered entries and
6,804,256 markers. No native mismatch or earlier live discrepancy
remains within those limits. The end audit extends the comparison
through the final state each reader consumed.

Of the 675 registered IDs, 610 have observations. The
[operation counts](operations.tsv) include 2,415 matches,
100 blocked cases and 3,618 untested cases. The [structural
screen](sim-120.json) leaves 282 paths grouped by 244 first
differences and 103 observed action paths with unmatched channels.
These remain leads for testing. A count of paths does not measure
desyncs.

A partial aim514-p capture ended mid-line at tick 135, despite zero
native mismatches. Disk space was low at the time. The cause remains
unknown. Preserve the failed capture privately. A fresh run of both
arms retained the tick 199 end marker. Only the complete pair enters
the comparison.

## After playback

Twenty-four recordings pass every strict check. The [end audit](../T616/README.md)
separates unequal output after the last consumed state from the
eleven absent scheduled reports. The [three changes in strict
verdict](changes.tsv) all occur after playback. Repeat both arms
of each [pair](tail-repeat.tsv). The UEL0001 loss repeats with
one additional view and ten entries. The UEL0401 docking gain
disappears on repeat, with three additional views and 30 entries.
The factory gain repeats. Only the factory pair reads changed
files. All repeated live observations agree.
