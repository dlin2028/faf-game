# D05 DDS observations

The desktop factory placement test adds **14 DDS paths** and records the first data access for **three existing paths**. The comparison starts with the frozen 3,046 paths plus the D04 additions and role changes. The sole input trace is `spec/reference/fixtures/D05/seat1.tsv`.

| Scope | Load | Stat only | Distinct paths |
| --- | --- | --- | --- |
| Through D04 | 1,447 | 1,903 | 3,350 |
| D05 alone | 1,171 | 1,751 | 2,922 |
| New in D05 | 14 | 0 | 14 |
| Through D05 | 1,464 | 1,900 | 3,364 |
| Combined under `/textures/ui/` | 1,247 | 263 | 1,510 |

The UI accounts for three additions and one promotion. D05 adds no cursors. All 205 known cursor paths had data access.

## Applying the tables

Append the 14 rows of [textures-extra.tsv](textures-extra.tsv) to a copy of the inventory through D04. Each row records a virtual path, role, width and height in pixels, mip count including the base level, and source encoding. A missing or zero count means one level.

For each path in [textures-promotions.tsv](textures-promotions.tsv), replace `previous_role` with `role` and keep the previous header measurements. The `seats` field identifies seat 1 for all three changes. A `map`, `read` or `open` event makes a path a `load`. A successful lookup alone leaves the role at `stat` unless an earlier trace already recorded data access.

## Evidence and limits

All 17 changed paths had a memory map event. This establishes an access request. The trace cannot show whether a texture appeared on screen or whether factory placement alone caused the request.

The assessor matched the 14 new paths to unencrypted stored ZIP entries and read fixed DDS header fields. Two reads gave identical results. A separate comparison checked additions and promotions against the trace and the earlier inventory. No pixels, scripts, layouts or palettes entered the tables. Independent designs remain the implementer's responsibility. This record grants no redistribution rights and gives no legal opinion or compatibility guarantee.
