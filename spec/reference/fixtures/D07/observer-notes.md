# D07 texture and model observations

The four desktop tests covered land factories, engineer and scout production, and rally commands across four factions. They add 56 DDS paths and three SCM paths to the inventory through D06. The traces also record the first data access for 36 previously known DDS paths and seven previously known SCM paths.

## Textures

| Scope | Load | Stat only | Distinct DDS |
| --- | --- | --- | --- |
| Through D06 | 1,552 | 1,892 | 3,444 |
| D07 alone | 1,446 | 1,882 | 3,328 |
| New in D07 | 56 | 0 | 56 |
| Through D07 | 1,644 | 1,856 | 3,500 |
| Combined under `/textures/ui/` | 1,270 | 248 | 1,518 |

The UI accounts for eight additions and nine promotions. D07 recorded data access for all 205 known cursor paths and added none.

Append [textures-extra.tsv](textures-extra.tsv) to a copy of the DDS inventory through D06, skipping the header. Each row records the virtual path, role, width and height in pixels, mip count including the base level, and source encoding. An absent or zero mip count means one level.

Apply [textures-promotions.tsv](textures-promotions.tsv) by virtual path. Replace `previous_role` with `role` and retain the earlier header measurements. The `seats` field identifies the seats with a data event. A positive `map`, `read` or `open` count gives a path the role `load`. A successful lookup alone leaves the role at `stat` unless an earlier trace already recorded data access.

The inputs are under `spec/reference/fixtures/D07/`. Each row compares a single seat with the inventory through D06. The seats share paths.

| Trace | Distinct DDS | Load | New paths | Promotions |
| --- | --- | --- | --- | --- |
| `seat1.tsv` | 2,931 | 1,193 | 8 | 10 |
| `seat2.tsv` | 2,985 | 1,203 | 19 | 11 |
| `seat3.tsv` | 2,982 | 1,190 | 18 | 12 |
| `seat4.tsv` | 3,138 | 1,355 | 31 | 17 |

## Models and clips

D07 recorded 1,419 distinct SCM paths, including 45 with data access. Each seat read all three new paths in [models-extra.tsv](models-extra.tsv) once. Each file reports version 5 and a total bone count of one. Under the index convention in `models.md`, zero is the only ordinary slot. The count supplies no selector name or transform.

The model extension uses the fields in `model-limits.tsv`. The provider and `read_in` identify the archive and trace. The version and total bone count are unsigned little-endian values at offsets 4 and 44. The assessor checked the four-byte SCM identifier and read only those two fields.

The following models already have entries in `model-presence.tsv`. Each gained one read in the indicated seat. The other three seats recorded only a lookup.

| Existing path | Seat with first read |
| --- | --- |
| `/units/uel0101/uel0101_lod1.scm` | 1 |
| `/units/uel0105/uel0105_lod1.scm` | 1 |
| `/units/ual0101/ual0101_lod1.scm` | 2 |
| `/units/ual0105/ual0105_lod1.scm` | 2 |
| `/units/url0101/url0101_lod1.scm` | 3 |
| `/units/xsl0101/xsl0101_lod1.scm` | 4 |
| `/units/xsl0105/xsl0105_lod1.scm` | 4 |

D07 recorded 170 distinct SCA paths, including ten with data access. All paths and read roles had earlier evidence. No other file type appears in the four D07 tables.

## Evidence and limits

The assessor compared D07 with the preceding trace tables, then checked the model and animation inventories with the later desktop observations through D06. Only the 56 new DDS files and three new SCM files required fixed header reads. All were unencrypted stored ZIP entries. Repeated reads produced identical tables. Separate checks verified path coverage, role changes and seats.

An access event cannot establish successful decoding, display or which command caused the request. No pixel data, geometry, poses, internal names, hierarchy, keyframes or scripts entered the handoff. The implementer supplies independent designs. This record grants no redistribution rights and gives no legal opinion or compatibility guarantee.
