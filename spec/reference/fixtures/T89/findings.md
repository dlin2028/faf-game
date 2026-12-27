# T89 · Group and child models reproduce five map-only failures

With only the original map added, sim-32 differed on 42 of 380 live
states. All ten scheduled checks agreed. The five map-only readers
reproduced every state and check file from [sim-28](../T25/compare-14-28.tsv)
byte for byte. This is a compatibility failure on every pilot field.

The [five recordings](README.md) use the T02 AI roster, seed 9821 and
a server cap at beat 75. R uses the original archives. M uses sim-32
with the same four original map files. Each R reproduced all 76
[published states](../T02/states.tsv). The counts below use one pair
per field. They exclude the repeat and the overlays.

| Field | Group paths | Child paths | M beats different from R | Differences | Later rows |
| --- | ---: | ---: | --- | ---: | ---: |
| SCMP_001 | 9 | 11 | 55 through 63 | 9 | 3 |
| SCMP_006 | 8 | 12 | 38, 52, 53, 55 through 63 | 12 | 3 |
| SCMP_010 | 7 | 9 | 57 through 63 | 7 | 3 |
| SCMP_030 | 2 | 3 | 57, 59 through 63 | 6 | 3 |
| SCMP_033 | 2 | 3 | 55, 57 through 63 | 8 | 14 |

All 26 later rows agreed between readers. Those rows start at beat
76 and have no live counterpart. SCMP_001 also had a second R and M.
Each repeat matched its own first run. The first R retained the
[failed attribution check](README.md#version-attribution-correction).
An offline review of that attempt confirmed the replay version and
launch-record fixes. The separate repeat did not replace it.

## What the substitutions changed

The four [retests](transfer.md) met their predictions after the
first SCMP_001 result. The selected model paths
have the same hashes in the sim-9 and sim-32 manifests. On each field,
putting the group and child models together above R reproduced M.
An empty mount and the complementary selection X each reproduced R.
X substitutes every other positively read independent path above R.
It differs from the [T29 converse](../T29/README.md), which removed
the selected models from the independent provider.

SCMP_001 and SCMP_033 also had the [separate substitutions](isolate.md).
The environment alone and all paths together reproduced M. The other
paths alone and the environment without the selected models reproduced
R. G alone and C alone each changed exactly the same beats as M.
G reproduced M on only one changed beat, SCMP_001 at 56. C reproduced
none of the changed values. The two single selections differed from
each other on all 17 changed beats. Equal intervals concealed different
values. Every comparison includes the later rows and both checks.

## Input and warning checks

The [39 readers](pilot.tsv) include 10 ordinary runs, 2 repeats and
27 overlays. Each used the [pinned reader and Lua archive](../../../reproduction/pins.json),
focus −1 and the [sim-32 installation](../../../forms/sim-32/edition.json).
The receipt review checked replay and map pins before and after,
launch arguments and the hash of the prescribed mount order.
Each reader reported FAF 3840 from replay and fixes 0x1F from the launch
record. The Lua environment matched L27. Each had 5,334 identifiers
in [T02 order](../T02/registry.tsv), both reports at 0 and 50, no native
mismatch, no crash and no natural end. The recording preflight placed
both reports at source 0, with 0 and 14 prior advances beyond their
respective beats.

Every trace opened the map and mapped its save and script once.
The descriptor had no traced operation. Seven of nine FAF packages
supplied data. The sorted positive operations from those packages
matched within each field. The independent provider omitted five
reference mod metadata mappings. After excluding those mappings,
all other provider operations matched within each field, including
both mappings of the default wreckage blueprint. Every selected
overlay path resolved to the intervention. Metadata query totals
varied. Nine directory queries returned no entries for hooks, extra
blueprints, preferences, custom factions and custom units. M had
one more empty query for mods.

Each reader retained seven warnings, including a session initialization
fault on GetPreference with one traceback. SCMP_030 had two further
warnings about rally points without expansion markers in every arm.
There were no error lines or new warning classes.

## Recheck the measurements

Run `node --test pilot.test.mjs` here. The [test](pilot.test.mjs)
applies [changed values and later samples](changes.tsv) to the
published T02 rows. A dash means that the field had no separate
G or C test. The test rebuilds the native state, check and registry
files with final CRLFs and compares their SHA-256 values with the
reader rows. It also checks the earlier sim-28 pins, the
[T08 links](../T08/children.tsv), [T02 operations](../T02/access.tsv)
and [T29 counts](../T29/only.tsv).

`residual_sha256` covers each positive provider operation after
removing the mount prefix and the five mod metadata mappings.
`faf_sha256` covers the FAF operations with the package filename
retained. Each row contains a lowercase operation, a space and a
slash-separated path. Only residual paths start with a slash.
Sort with duplicates and terminate each row with LF.
`original_ops` includes the five mod mappings where present.
Both provider counts exclude map and reader operations.

These tests establish sufficiency on the five reused prefixes.
An independent roster, seed or authored field could refute transfer.
The [T28 reclaim differences](../T28/findings.md) remain unresolved.
The observations supply no original layouts or replacement recipe.
They establish neither standalone map support nor a complete game,
live peer match or service exchange.
