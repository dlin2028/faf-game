# Headquarters and support production

Generate the [specified orders](../../../changes/2027-01-01-support-factories.md) from the repository root.

```powershell
node tools/differential/main.mjs plan --family supportPilot --out out/supportPilot
node tools/differential/main.mjs plan --family supportRest --out out/supportRest
```

The [reference](arms.tsv) and [sim-132 reader](readers.tsv) used seed
9821 and the same inputs within each pair. All 16 recordings matched through
their caps across 7,916 states and views, 174 computed and stored checks
and 311,068 ordered entries. Of 282,135 markers, 186,952 sampled slots.
The ordinary and instrumented scripts agreed on shared behavior. See
[loads](loads.tsv) and [post-cap differences](suffix.tsv). Each tail differed
and both armies remained unresolved. These local diagnostics used synchronous
reference logging and controlled map mounts. Hexadecimal poses use
binary32 XYZ WXYZ. Forward samples carry XYZ followed by forward XYZ.

The [32 direct production routes](routes.tsv) pair tier 2 and 3 headquarters
with all 16 land and air support factories of the four factions. Each test
has both headquarters active on army 1. It covers no loss of a prerequisite.
The pilot selects Seraphim. The second plan selects the other factions.
The [terrain check](terrain.tsv) covers the footprints and exit corridors.
Obstacle distances refer to origins.

All products appeared in focus at poll 13, attached at 14 and grew at 15.
The 16 support factories [held](holds.tsv) their fractions, focus and
attachment from 31 through 45. Growth resumed at 46. Every factory lost
focus on completion and the child became its own parent on the next poll.
The [sampled balances](balances.tsv) and progress show no starvation.

Join [site timings](sites.tsv) to [transitions](transitions.tsv.gz) and
[slot measurements](points.tsv.gz). These are script observations. The
test establishes neither unobserved local rotations nor consumption of
each point by the engine. [T726](../T726/README.md) tests a queue getter
and arrival in a separate configuration.
