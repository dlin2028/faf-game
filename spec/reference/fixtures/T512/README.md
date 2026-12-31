# T512 · Player negotiation and local results

The [Player profile](../../../changes/2026-12-31-player-negotiation.md)
keeps the Local profile's startup isolation and lets scfa-re negotiate
with a lobby peer by default. The adapter plan no longer supplies two
zero feature masks. LAN and skirmish plans retain their existing behavior.

Both PowerShell editions built and verified separate sim-108 installations.
After relocation each contained 6,575 files totaling 3,492,001,804 bytes.
Only Play.ps1 changed from the Local inventory. A separately calculated
manifest matched both installations. Checking one as Local failed as
expected. The two shells also passed the custom and automatic seat plan
checks and rejected fractional values before integer conversion.

| File | SHA-256 |
| --- | --- |
| Player manifest | `5f7357e5407501a2ffa253bdb0f5be4adc63d9a4f5c036eec0d2c69fd1f26854` |
| Play.ps1 | `d6782d91b7309dab97623fec4ea9281807c4d2410dd8a09901d01a3ecab35e78` |

## Two local games

Use the [L36 controller](../L36/method.md) with the custom seat and
[L37 checks](../L37/method.md). Start the Player adapter plan unchanged.
Use separate profiles, loopback ports and working directories. Preserve
the controlled move, delayed self-destruction, per-beat logs, console
log retention and safety cutoff at beat 435. The controller exercised
the authored Silence Ridge field. Neither game reached the safety cutoff.

| Game | Host | Guest | Move | Self-destruct order | End | Last statistics update |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| a101 | North | South | 110 | 155 | 311 | 311 |
| a102 | South | North | 111 | 155 | 315 | 311 |

The [seat log](seats.tsv) gives one-based event positions for each peer.
The guest's join also opens its connection. Each peer reached its
assigned slot, launched and reported army 2 defeated, army 1 victorious,
then GameEnded. All four processes closed normally. Statistics matched
between peers within each game. The last statistics update in a102
preceded GameEnded by four ticks.

The [two writers](games.tsv) per match produced an identical command
stream with matching authority. The headers differed in 1,250 bytes
across five reordered tables. Keep both original recordings. All
[14 scheduled checks](reports.tsv), including each beat zero, match
the live logs at the corresponding command positions.

## Playback

Both [headless readers](readers.tsv) processed each of the four
recordings. Within each match all four reads have equal state, check
and sync digests, the same end beat and both results. Hash the state
and check rows as UTF-8 with LF after every row. A concurrent desktop
playback temporarily created an extra keyframe file inside one
installation. The verifier rejected that attempt. After the desktop
exited the same verifier accepted both unchanged installations and the
complete second pair of recordings.

The [desktop comparison](desktop.tsv) hashes the concatenated per-beat
files from zero through GameEnded. Four live streams and four opposite
playbacks matched in their own game intervals. Only a101's guest
playback also matched every shutdown file. The first postgame difference
occurred at 317 on a101's host and 320 on both a102 desktops. Each final
file contained 94 queued deletes. The shutdown comparisons remain open.

These tests exercise a local controller and two installations of the
same provider. Automatic seating was checked in plans only. No live FAF
service, unmodified original opponent or stock-map exchange was tested.
