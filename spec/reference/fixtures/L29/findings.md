# L29 · Four matching playbacks with the original SCMP_012 map

**Sim-32 with the original map reproduced both L27 recordings from
each game.** All 16 [output files](streams.tsv) matched their
original-data counterparts byte for byte. These were offline
headless playbacks on FAF 3840. The map remains an original input.
Standalone map support, mixed live play and service admission remain
open.

## Outcomes

Each row covers both writers. The end is the first GameEnded in
reader Sync. The counts include the end row, with two later rows
checked separately per recording.

| x64 role in L27 | Defeat | Victory | End | States through end | Later beats |
| --- | --- | --- | ---: | ---: | --- |
| Host | Army 1 at 177 | Army 2 at 229 | 259 | 260 | 260–261 |
| Guest | Army 2 at 173 | Army 1 at 225 | 255 | 256 | 256–257 |

The assessor compared every [state](../L27/states.tsv) and computed
check. Each of six checks at 0, 50, 100, 150, 200 and 250 agreed with
both [stored sources](../L27/cases.json), paired by source and beat.
All four [readers](readers.tsv) exited zero, ended normally and
reported no mismatch, desync or crash.

The private verifier ran `verifyReplayOutcomes` on each new and
original Sync dump with its lane file. It checked every frame length,
army result, end beat and both later rows. Each reader also logged
two recorded client end messages. Those messages describe the
[earlier desktop game](../L27/findings.md). They supply no independent
live end beat.

## What the readers used

The [access counts](access.tsv) cover every traced row. Each run
opened the original map and mapped its save and script once each.
The descriptor was in the mounted set of four. It had no traced
access. There was no `.scd` access. Seven of the nine mounted FAF
packages supplied data. The reader registered all 5,334 identifiers
in [T02 order](../T02/registry.tsv).

Each run mapped one [generated blueprint](generated.tsv) twice
and read 21 distinct generated models once each. All 3,272 generated
metadata queries resolved to [sim-32](../../../forms/sim-32/edition.json)
manifest entries. The trace distinguishes metadata and directory
queries from opens, mappings and reads. Each pair had the same
positive data operations, including multiplicities. One extra FAF
metadata query accounts for the first pair's different row counts.
`data_sha256` covers sorted positive operations on FAF packages,
generated content and the reference map. `trace_sha256` covers the
complete private trace.

Eight of 15 directory queries returned no entries, covering hooks,
additional blueprints, preferences, mods and custom factions.
Each reader retained the seven L27 warnings. These included a
missing preferences file and a session initialization fault on
GetPreference with one traceback. There was no new script fault,
model or effect warning, or error line.

## Recheck

Run `node --test evidence.test.mjs` here. The tests rebuild the
native state, check and registration text with final CRLFs, compare
all four stream digests and results to L27, and cross-check the
generated input digests against public records. The [private
protocol](README.md) covers input verification and native playback.
The public tables contain no recordings or original map data.
