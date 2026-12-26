# D04 DDS observations

The four desktop selection and move tests add **304 DDS paths** to the frozen 3,046. They also record data access for **434 existing paths** that previously had only a positive lookup. The combined inventory has 3,350 distinct paths.

| Scope | Load | Stat only | Distinct paths |
| --- | --- | --- | --- |
| Frozen inventory | 822 | 2,224 | 3,046 |
| D04 alone | 1,330 | 1,923 | 3,253 |
| New in D04 | 191 | 113 | 304 |
| Combined after promotions | 1,447 | 1,903 | 3,350 |
| Combined under `/textures/ui/` | 1,243 | 264 | 1,507 |

The UI accounts for 296 new files and 410 promotions. D04 recorded data access for all 205 known cursors, including 19 previously seen only in lookups. It added no cursor path.

## Applying the tables

[textures-extra.tsv](textures-extra.tsv) contains only new paths. Append its rows to a copy of the frozen inventory. Each tab-separated row records the virtual path, role, width and height in pixels, mip count including the base level, and source encoding. A missing or zero mip count means one level.

[textures-promotions.tsv](textures-promotions.tsv) identifies existing rows by `vpath`. Change only the role from `previous_role` to `role`. The comma-separated `seats` field identifies every D04 seat with data access for that path. Retain the dimensions and encoding from the frozen inventory.

Each path gets `load` if any seat recorded a positive `map`, `read` or `open` count. Otherwise a positive lookup gives `stat`. The combined inventory keeps any earlier `load`. An access event does not establish successful decode or display.

## Evidence and limits

The inputs are the four `.scd` provider traces under `spec/reference/fixtures/D04/`. Each seat count compares with the same frozen inventory. Seats overlap.

| Trace | Distinct DDS | Load | New paths | Promotions |
| --- | --- | --- | --- | --- |
| `seat1.tsv` | 3,030 | 1,276 | 188 | 406 |
| `seat2.tsv` | 3,095 | 1,301 | 201 | 422 |
| `seat3.tsv` | 2,930 | 1,127 | 41 | 401 |
| `seat4.tsv` | 3,073 | 1,274 | 236 | 410 |

The assessor read fixed DDS header fields only for the 304 new paths, after matching each unencrypted stored ZIP entry. Repeat reads produced identical tables. A separate comparison checked each addition, role and promotion seat against the traces. The frozen table retained SHA-256 `3640EA088345E31D435424C7275468E0D16ECE077B8FF75610A4475F17097135`.

The tables contain no pixel data, layouts, palettes or scripts. Independent designs remain the implementer's responsibility. This record grants no redistribution rights and gives no legal opinion or compatibility guarantee.
