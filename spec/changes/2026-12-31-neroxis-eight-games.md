# T548 · Seven and eight occupied seats

Use the [eight-start setup](2026-12-31-neroxis-eight.md) on
the T547 three-map sim-113 installation and the isolated original
FAF 3840 data provider with its separately generated field.
Follow [T537](2026-12-31-neroxis-rosters.md) for execution, sampling,
read order and rejection conditions. Preserve the two native files
per case without conversions. Compare every live state, scheduled
check, order and timed result, then all four combinations of
writer and reader.

Keep simulation seed 4165, limit 28,000 and default options.
Assign Test1 through Test8 in increasing seat order. The [north
starts](../reference/fixtures/T547/starts.tsv) use team 2, south
team 3. Retain the civilian army list and launch order.

| Seat | Faction | Team | AI |
| ---: | ---: | ---: | --- |
| 1 | 1 | 2 | rushcheat |
| 2 | 3 | 3 | easy |
| 3 | 2 | 2 | adaptivecheat |
| 4 | 4 | 3 | medium |
| 5 | 4 | 2 | techcheat |
| 6 | 1 | 3 | turtle |
| 7 | 3 | 2 | turtlecheat |
| 8 | 2 | 3 | tech |

Run **eight** with all rows and **seven** with only seat 8 closed.
Require exactly 3,361 bytes and SHA-256
`7027b5dc6910e48ec9031bec8dbaf4358ea543022255eed16e4669a463ee897d`
for eight. Require 3,078 and
`9d6d0b8aec78bdc771d7234168f78258e2dc63c27d25827bc28b929b66fe73ec`
for seven. Verify the same setup separately on each writer.
Check actual field resolution, the two additional boulder placements,
the last occupied seat, unit creation, AI warnings, resource and
score events, end, stored reports and reader shutdown. The
boulder root orientation is a structural candidate. Do not assign
a live difference to it without an observed consumer.

Keep a stopped or incomplete comparison. Record missing reports and
differing native shutdown lengths separately. A cutoff without an
end cannot establish game completion. Keep the full schedules and
verified playback identities even if the two writers report checks
at different command offsets. These are private AI trials.
