# T525 · One independent Neroxis map

Follow [the map protocol](../../../changes/2026-12-31-neroxis-input.md).
The [case](map.json) records the complete name, decoded parameters
and seven expected file identities. The [picker points](markers.tsv)
are functional start and resource coordinates for this generated field.
Earlier original maps play no part in producing it.

## Dependencies and execution

Use the command jar from
[Neroxis 1.23.0](https://github.com/FAForever/Neroxis-Map-Generator/releases/tag/1.23.0).
The measured jar is 24,280,607 bytes, SHA-256
`7dd7861a4b12a806bfedd5b13fe0a57ed1be41a0f3e9d2ed47df033a76df24fc`.
The measured Windows x64 runtime is Eclipse Temurin 25+36 LTS
from the FAF client distribution, independent of the game directory.
Its bin/java.exe is 50,344 bytes, SHA-256
`6e260af20c51a039588329374038ddf7a8c1d6362a9b8531b1b71b9764d49604`.
The 430 runtime files total 287,603,449 bytes. Their ordered digest is
`ceee3559c86689fb5833c9b33af295a46e340930e1f747d525fab8ba1cbad0d9`.
To compute that digest, sort the case-sensitive relative paths with
forward slashes by code unit. Hash a compact UTF-8 JSON array of objects
with keys path, bytes and sha256 in that order. Use decimal byte counts,
lowercase hex and no trailing newline. Pin the tested set for this
experiment. Other runtimes need their own measurements.

Give the program a new local directory for home, temporary files and
working directory. Set the active processor count to 4 and maximum heap
to 2 GiB. Disable JVM performance-data files with `-XX:-UsePerfData`.
The first isolated trial rejected the extra directory they created.
Exclude inherited Java and classpath options. Run in two
separate processes, first with `--parse` then with `--out-path` set to
the new directory. Supply `--map-name` on both. Keep a decimal string
for the seed and require the generator's unquoted exact integer. Reject
nonzero exit, unexpected parse output and timeouts. Recheck the
dependencies, inventory and contents before publishing to a fresh
destination. Generation only needs this runtime and jar. The prepared
map needs neither at play time.

## Findings

Two separate runs produced seven files totaling 15,510,067 bytes each.
Both matched the ordinary peer's existing local vault byte for byte.
Their ordered digest with the same rule is
`07ce0cb357b393412b55de033cba0e0a12c71ddee19ff2008bb78f1e79cf14e2`.
There was no file transfer to the peer. The directory uses the complete
map ID including dots. No revision suffix is appended. The playable
square extends from 160 to 864 on each axis inside a 1,024 square.
Use coordinates as recorded for the full field preview.

This establishes repeatability for one name on one runtime. It leaves
service acquisition, simulation, display and other options open.
Keep jars, runtimes, generated files and original application data
out of the repository. No permission to redistribute those inputs or
their output is inferred from a successful local run. Apply the
[provenance review](../../rights.md) before any distribution.
