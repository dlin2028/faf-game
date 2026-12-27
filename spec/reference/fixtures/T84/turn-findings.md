# T84 · Both perpendicular starts failed the heading check

All eight [eligible observations](turn-gates.tsv) failed at tick 8.
The owner heading at 8 differed from the value at 5 in both arms on
each field, whether the script used [Warp](perpendicular.md) or set
[heading at creation](creation-heading.md). The gate prevented all
dependent spatial readings. No perpendicular comparison of object
position or orientation qualified. This result gives no size or cause
for the heading change.

## Controls

The [18 readers](turn-readers.tsv) comprise nine per setup. Each
setup used its own plain reference and one-model controls on both
recordings, then repeated those roles with the unchanged idle observer.
The observed files matched their accepted plain files in full.
The corresponding [complete profiles](turn-streams.tsv) also matched
between setups, including all later rows.

* The first Warp final3 R plain reader lacked view 64 and 301 entries.
* The first creation-heading final2 R plain reader appended view 74
  and 276 entries.
* In each case the shorter files were exact prefixes. Live entries,
  states, checks and registrations agreed. The full comparison uses
  the new plain repeat. Both initial attempts remain separate.

The first Warp final3 R checker incorrectly required a stored report
for each computed check. The corrected checker compares the reports
actually present. No recording or native output was changed. All
nine final3 readers computed a check at 50 with no stored report
and exited 0. All nine final2 readers, including the new references,
disagreed with the original stored report at 50 and exited 1. Each
reader logged eight other warnings and one traceback, with no script
error, crash or natural end.

## Differences within each new field

Under both starts, [01B against R](turn-differences.tsv) changed
only entry key `e 50000007` on 5–71 and 02C against R changed only
`e 5000000e` on 5–62. Their states and views differed on those same
intervals. Both substitutions changed computed check 50 and preserved
check 0. All other ordered keys and values agreed. Live ends at 60.

The [event transitions](turn-events.tsv) agreed between arms and
between starts. Every move was accepted at 9. No activation, attack
or building was observed. Compared with the [initial fields](idle-findings.md),
the relocated actors stopped moving sooner. URL0001 retained the
same activity and remained event-only.

| Owner | Moving | First idle | First idle with command complete |
| --- | --- | ---: | ---: |
| UAL0401 | 10–39 | 40 | 41 |
| URL0402 | 10–38 | 39 | 40 |
| URL0001 | 10–52 | 53 | 54 |

Run `node --test turn-evidence.test.mjs` to check the public records.
The [settled interval](settled.md) is a separate experiment.
