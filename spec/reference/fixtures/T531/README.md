# T531 · Two AI matches on Syrtis Plateau

On 31 December 2026, the reference and [T529 Player](../T529/README.md)
servers independently finished each [T531 case](../../../changes/2026-12-31-neroxis-ai.md).
Each writer's native recording ran with both sets of data on the same
pinned headless executable. These local runs leave ordinary lobby service,
map acquisition and reciprocal desktop replay untested.

| NoRushOption | End | Equal live states | Equal checks | Test1 builds | Test2 builds | Army 2 defeat | Army 1 victory |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Off](default.json) | 6255 | 6256 | 126 | 409 | 109 | 6173 | 6225 |
| [1](norush.json) | 6631 | 6632 | 133 | 426 | 114 | 6549 | 6601 |

Within each case both writers agreed through the end. All four readers
also agreed on the two shutdown states and ordered Sync results. Between
cases both providers first differed at state 485 and check 500. These two
observations alone cannot establish why the end times differ.

## Reproduce

From the project root with Node 24, check the screened evidence offline.

```powershell
node --test tests/neroxis-ai-531.test.mjs
```

For fresh Player runs use the T529 installation, the three pinned
[T289 tools](../T289/providers.tsv) in `.tools-build/src` and new
private output directories. The optional `--review` argument rechecks
an existing run. These commands run only the Player server and its own reader.

```powershell
$player = '.\out\Neroxis Player'
node tools/neroxis-ai.mjs $player '.\out\T531-default' default
node tools/neroxis-ai.mjs $player '.\out\T531-norush' norush
```

1. Verify [the seven field inputs](../T525/files.tsv) from the
   [T525 generator recipe](../T525/map.json). Use FAF 3840 with fixes
   `0x1F`, seed 4165 and all 33 typed defaults. Change only NoRushOption
   to the string `1` in the second request. Match each serialized input
   to [identities.tsv](identities.tsv). Test1 and Test2 occupy starts 1
   and 2. Starts 3 and 4 stay closed. ARMY_17 and NEUTRAL_CIVILIAN follow
   the builders and have no results or command sources.
2. For the private reference comparison, specification reviewers use the
   same input bytes with [these ordered mounts](mounts.tsv), a separate
   vault and isolated profiles per process. Run the server at speed 10
   with a 28,000-beat safety cap. Keep every attempt. Require natural
   results and physical advance EOF. Preserve the recording hash before
   and after reading it at focus −1 with each provider. Keep recordings,
   profiles and raw traces private.
3. Compare the live tables from zero through end and reports every 50
   beats. Check reader output against those rows plus the two shutdown
   rows in each samples table. The offline test recomputes state, check
   and registration hashes from space-separated pairs with CRLF, then
   checks [command framing](../../replay.md#command-records) against the
   source-zero selection, unit advances and stored reports. It checks
   the supplied receipts for artifacts that remain private. Player writer
   and self-reader timestamps come from the launch and process files'
   UTC write times. Other timestamps bracket the process calls.

## Recorded differences

Every report payload matched. Delivery first differed at beat 150 in
both games. The [default recording](default-reports.tsv) differs in 95
placements starting at byte 4654 and has 6267 reference versus 6269
Player advances. [No-rush](norush-reports.tsv) differs in 108 placements
starting at byte 4666 and has 6643 versus 6641 advances. These offsets
are zero-based. The extra advances follow game end. Preserve the full
stream differences separately from agreement through the terminal advance.

All eight [reader traces](field-operations.tsv) opened terrain and mapped
save and script from the expected provider. [Access counts](access.tsv)
cover successful lookups only. Reference readers reached five extra mod
descriptors with no enabled mods. One default reference reader had one
fewer metadata lookup with unchanged payload coverage. The reviewer checked
3,290 distinct Player content files against the manifest. Each process
logged one preferences initialization fault and seven other warnings.
No gameplay script fault or desync was reported. Server mounts came from
logs. Only readers supplied disk traces and registration order. The runs
did not measure attachment transforms.
