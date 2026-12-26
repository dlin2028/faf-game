# D06 DDS observations

The four desktop tests covered selection, commander self-destruction and game end across four factions. Compared with the inventory through D05, the tests add **80 DDS paths** and record the first data access for **eight existing paths**.

| Scope | Load | Stat only | Distinct paths |
| --- | --- | --- | --- |
| Through D05 | 1,464 | 1,900 | 3,364 |
| D06 alone | 1,417 | 1,917 | 3,334 |
| New in D06 | 80 | 0 | 80 |
| Through D06 | 1,552 | 1,892 | 3,444 |
| Combined under `/textures/ui/` | 1,253 | 257 | 1,510 |

Of the new paths, 64 are under `/textures/particles/`, nine under `/env/` and seven under `/effects/`. Six of the eight promotions are UI files. D06 recorded data access for all 205 known cursor paths and added none.

## Applying the tables

Append [textures-extra.tsv](textures-extra.tsv) to a copy of the inventory through D05, skipping the header. Each row records the virtual path, role, width and height in pixels, mip count including the base level, and source encoding. An absent or zero mip count means one level.

Apply [textures-promotions.tsv](textures-promotions.tsv) by virtual path. Replace `previous_role` with `role` and retain the existing header measurements. The `seats` field lists the D06 seats with a data event. A positive `map`, `read` or `open` count gives a path the role `load`. A positive lookup alone leaves the role at `stat` unless an earlier trace already recorded data access.

## Evidence by seat

The four inputs are under `spec/reference/fixtures/D06/`. Each row compares a single seat with the same D05 baseline. The seats share paths.

| Trace | Distinct DDS | Load | New paths | Promotions |
| --- | --- | --- | --- | --- |
| `seat1.tsv` | 2,801 | 1,052 | 41 | 7 |
| `seat2.tsv` | 2,980 | 1,189 | 24 | 8 |
| `seat3.tsv` | 2,979 | 1,186 | 28 | 7 |
| `seat4.tsv` | 3,133 | 1,341 | 38 | 5 |

## Other archive requests

The traces list 1,416 distinct SCM paths and 162 SCA paths. All previously appeared in the 12 earlier tables covering D01, D03, D04, D05, T01, T02, T03 and T06. D06 recorded data events for 22 SCM paths and two SCA paths.

Only one previously known non-DDS path changed from lookup to data access. All four seats queried `/effects/quantumwarhead/quantumwarheadeffect01_lod0.scm`. Only seat 2 recorded a read. That seat also recorded the first data access for the corresponding albedo DDS. This comparison used trace fields alone.

## Limits

The assessor read fixed DDS header fields for the 80 new paths after matching unencrypted stored ZIP entries. The repeated measurement produced identical tables. A separate trace comparison checked the paths, roles and promotion seats. A data event cannot establish successful decoding, display or which action caused the request.

The handoff contains no pixel data, scripts, palettes or layouts. Independent designs remain the implementer's responsibility. This record grants no redistribution rights and gives no legal opinion or compatibility guarantee.
