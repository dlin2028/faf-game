# T353 · Installed sim-91 map inputs

The [preflight](method.md) checked 6,560 installed files and the pinned
init. The [summary](summary.json) identifies the manifest, engine, FAF
revision, stock index and root mounts. The [per-field table](fields.tsv)
preserves each of the 115 IDs and all 460 virtual path declarations.

| Installed scope | Fields | Present paths | Absent paths | Unknown paths |
| --- | ---: | ---: | ---: | ---: |
| Stock | 54 | 0 | 216 | 0 |
| Independent | 61 | 244 | 0 | 0 |

The [nine verified packages](packages.tsv) had 12,468 file entries and
no direct map members. The following content root supplied none of the
54 stock scenario descriptors, terrain files, saves or scripts. Each
independent field supplied all four paths with its own atlas digests.
No alias or alternate mount resolved a missing stock path.

For every stock ID ordinary selection lacks its scenario descriptor.
When the recording provides scenario information, the first unresolved
input in the replay preflight is the binary terrain. T350 measured actual
load failures on six recordings. The other 48 stock IDs have a static
input finding here. This preflight executed no simulations or Lua and
cannot establish the native failure sequence for those cases.

## Remaining requirements

The verified independent fields can continue to serve as standalone
controls. No additional stock field is playable from the measured inputs.
The [functional requirements](../../../FAF3840.md) still need matching
geometry, movement costs, resource and prop placement, spawns, scripts
and transitions for the actual revisions. Aggregate counts and digests
cannot supply those values. Separately, the [project review](../../../changes/2026-12-24-map-rights.md)
records outstanding clearance for standalone use and distribution.
This inventory resolves neither obligation. No player launch behavior
or installation input changed.
