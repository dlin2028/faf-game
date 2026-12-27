# Independent T71 and T73 check

All 54 T73 recordings placed the 12,344 live checks at their scheduled
beats. An independent command scanner counted source selections and
unit advances through the last packet of each recording. All recorded
digests agreed with the reader. Each live digest also agreed with both
servers. In T71, eight final live checks were absent. A39 at 6700 and
A38 at 9300 matched reader checks after the end. Of 12,338 recorded
reports in T71, 11,694 arrived late by up to 94 advances.

A separate decoder visited 615,904 frames per arm. Each first
`GameEnded` matched its server's end. The 277 army updates matched
across arms in wire order, result and beat. Each army had one live
update. No shutdown frame added a result. The individual outcomes
agreed with each server result and the saved T51 observations.

## Reader requests

The [54 comparisons](independent-check.tsv) use the exact operation
and operand in each log. Ten rows per log refer to a batch-specific
tool, replay or local profile. The comparison replaces only that
directory prefix. It preserves suffixes and search arguments.
Column positions start at one. Deltas subtract T71 from T73.

| What changed | Pairs | Observation |
| --- | ---: | --- |
| Total rows | 39 | 1,378,382 rows in T71 and 1,378,377 in T73 |
| Counts by operation | 41 | A14 and A19 have offsetting read and stat deltas |
| Counts by operation and operand | 44 | A52, A35 and A34 also have offsetting stats at different paths |
| Distinct operations and operands | 0 | No operation gained or lost a path |
| Order | 54 | Both map and stat differ even after retaining just the first occurrence of each operand per operation |

Read counts changed on 26 fields. All 40 differing field and path
combinations concern nine shared SCM paths, seven in content and
two in packages. Each had at least five reads in each affected pair.
T73 had 28 additional and 44 fewer reads across those combinations.
First reads were in the same order on all fields.

Stat counts changed on 27 fields. Individual stat multiplicities
changed on 36 fields across 51 field and path combinations. All
concern 12 shared blueprint paths. Counts changed between one and two,
with 31 increases and 20 decreases. Other operations retained their
multiplicities. Removing every stat still left an order difference on
every field. So did removing all keys with unequal counts.

The [hypothesis](challenge.md) that only repeated stats vary fails.
The trace describes requests. It gives no call site, returned bytes
or proof that the differences were inert. A causal test would need
independent observations of request origin and completion, plus a
same-build control. These local Atlas results establish neither
ordinary service interoperability nor a production default.

## Recheck

Use Node 24. Run the synthetic tests from the directory containing
these scripts. The two private commands require the project and both
closed series directories in their original locations. Keep outputs
private. Compare the last command's output with the table above.

```text
node --max-old-space-size=80 --max-semi-space-size=4 --test --test-isolation=none access-review.test.mjs recording-review.test.mjs
node --max-old-space-size=80 --max-semi-space-size=4 check-producer.mjs access <project> <T71-series> <T73-series> > access.json
node --max-old-space-size=80 --max-semi-space-size=4 check-producer.mjs recording <project> <T71-series> <T73-series> > recording.json
node --max-old-space-size=80 --max-semi-space-size=4 screen-review.mjs access.json recording.json
```

Use a shell that preserves UTF-8 on redirection. A failed read or
validation stops the scan. The private inputs remain necessary for
the complete check. The synthetic tests cover report placement,
late or malformed commands, result boundaries and access projections.
