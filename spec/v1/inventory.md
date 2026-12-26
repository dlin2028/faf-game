# Reference inventory

The operator supplied three inputs beside the empty target working tree. The reference assessor examined installation metadata and archive directory entries. The design reviewers used the engine's C++ source, build description, and documentation. None of these observations establish that a reference match ran.

## Pin the inputs

| Input | Observed value | Use |
| --- | --- | --- |
| `scfa-re` | Git `3478e1617c8d20e97d5ec1789c58b70ebf759406` | Source of the engine interface and build dependency |
| `scfa-re/build/clang-x64-release/src/main_x64.exe` | `2026.12.004-3478e16`, SHA-256 `b074f963a9d15526df9679a5c7c9a1cc852396aa3f5eaed4b6979df8ce28ea3e` | Same bytes as the supplied `faf/bin_x64/main_x64.exe`. Two copies do not constitute an independent reference client. |
| `game/bin/SupremeCommander.exe` | File version `1, 5, 0, 1`, SHA-256 `c6783580c0b7a408ec2ad3bfe5eb1fdbeF31A60D92C1007FF9B90C33BB960AA0` | Installed executable. Establish its relationship to each peer version before using it as a comparator. |
| `faf/gamedata/faforever.faf` | SHA-256 `092ad90926c949f499b06d632354d1223905d880ebe3938af3ece63f9343c32d` | Pinned overlay. The digest alone does not say which files the session read. |
| Target repository | HEAD `73a48c0467dbe3e483273cd10be7ac7475348053` with all 139 tracked files absent at intake | Preserve the existing index. Do not recover an old implementation as design input. |

The generated engine build header lists game revisions 3835, 3840, and 3841 as tested upstream. That declaration is about engine development. It certifies none of this replacement content. The supplied `faf/bin` directory did not contain a patched `ForgedAlliance.exe` at intake.

## Stock map candidates

Use the following directory identifiers for tests. Include both ends of each range. Never alias a local terrain to a stock identifier.

| Prefix | Suffixes | Candidate count |
| --- | --- | ---: |
| `SCMP_` | `001` through `040` | 40 |
| `X1MP_` | `001` through `012`, `014`, `017` | 14 |

Each directory has a map file and companion scenario, script, and save entries. The remaining seven directories have campaign or tutorial names. Confirm eligibility with the pinned lobby. Investigate missing or additional rows before certifying the matrix. For every selectable scenario, establish revisions, configurations, armies, start positions, size, playable region, resource and prop behavior, pathing layers, and terrain queries from approved observations. The geometry and descriptive assets are outside this inventory.

## Package observations

The directory scan counted 17 SCD containers with 23,015 non-directory names, 11 NX2 containers with 12,490 names, and one FAF container with 1,177 names. The union has 27,798 paths after normalizing slashes, trimming leading slashes, and folding case. No archive supplied a top-level `maps/` entry in that scan.

| Container | Unit blueprint paths | Projectile blueprint paths |
| --- | ---: | ---: |
| SCD | 568 | 287 |
| NX2 | 606 | 305 |
| FAF | 295 | 28 |

Across containers the assessor found 607 distinct unit paths and 606 unit filenames. For example, the path `units/ueb0402/ueb4202_unit.bp` shows why a directory name alone is an unsafe identifier. Some names do not follow a fixed-length pattern. Track the resolved blueprint ID and its active source separately. Candidates for initial command-unit observations are `ual0001`, `uel0001`, `url0001`, and `xsl0001`. There is no verified build graph in this inventory.

For a repeat scan, enumerate only the central directory of ordinary unencrypted ZIP-format archives under each supplied `gamedata` directory. Count files matching `^units/[^/]+/[^/]+_unit\.bp$` and `^projectiles/[^/]+/[^/]+_proj\.bp$` after normalization. Do not expand or open members. Count map directories and check for the presence of their four companion filenames. Record missing files and unreadable archives separately. Compute file versions and SHA-256 from the named inputs. Keep reference measurements outside the product and its build.
