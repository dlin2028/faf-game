# T530 · Installed Player on Syrtis Plateau

Run `node --test tests/neroxis-pair.test.mjs tests/neroxis-peer-530.test.mjs`
from the project root to check the screened receipts offline. For a new
private observation, install [T529](../T529/README.md) and follow the
[procedure](procedure.md). The [T526](../T526/README.md) native recordings
remain private. The offline checks compare their recorded identities and
measurements without launching either client.

This is a controlled local test. Both profiles used explicit mounts and the
peer already had the map. Ordinary FAF service negotiation, map acquisition
and live per-tick state equivalence remain open. This case alone cannot pass
[S3, S4 or S5](../../../GOAL.md#acceptance-criteria).

Two fresh games finished in opposite roles. All four reciprocal native
desktop playbacks and two fixed Player playbacks reported both army
outcomes and both recorded ends, showed the score and exited zero.
All ten desktop processes exited without forced termination. The
controller and peers received loopback destinations. The 32-bit peer
bound its UDP port on all interfaces in both games. The guards found no
unexpected connections. See [postflight](postflight.json).

| Case | x64 data role | Match seed | Source after advances | Final advances | Defeat | Victory | Reader end |
| --- | --- | ---: | --- | ---: | --- | --- | ---: |
| [m51](m51.json) | T526 m01 fixed host pair | 26712848 | 0 after 101 | 267 | Army 1 at 177 | Army 2 at 229 | 259 |
| [m53](m53.json) | T526 m03 fixed guest pair | 233598079 | 1 after 109 | 276 | Army 2 at 185 | Army 1 at 237 | 267 |
| [m01](m01.json) | Fresh Player host | 20277070 | 0 after 113 | 280 | Army 1 at 189 | Army 2 at 241 | 271 |
| [m02](m02.json) | Fresh Player guest | 72638608 | 1 after 112 | 271 | Army 2 at 185 | Army 1 at 237 | 267 |

## Control and state agreement

The eight diagnostic reads of the fixed writer pairs reproduced T526 through all observations. The eight reads of the fresh pairs agreed on 2,160 state rows through end, 16 tail rows and 48 checks. With the fixed controls the totals are 4,272 through-end rows, 32 tails and 96 checks. All scheduled values at beats 0, 50, 100, 150, 200 and 250 agreed with both sources. The fresh files within each pair have distinct hashes, six reordered typed tables and equal command bytes. No first unequal operation was observed in these comparisons.

All sixteen traces matched 5,334 registrations in order, SHA-256 `bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0` for registry.txt. The x64 sessions reported FAF 3840 fixes 0x1F. Both desktop clients reported the required game revision. No explicit negotiated peer feature mask was observed. End beat, digest measurements and per-army outcome beats come from the shared diagnostic reader. Desktop playback receipts retain end counts and score status. See [summary.tsv](summary.tsv) for read and warning counts.

## Resource and warning observations

The two fixed Player playbacks had previously logged 114 field fallback attempts over 38 paths plus one failed scorch 003 load. Both now emitted zero such messages. Neither fresh game nor its desktop exchanges reported a texture lookup failure, load failure or fallback. The six x64 desktop logs explicitly showed one horizon lookup decode each. Neither fresh lobby recorded the random background number. The absence of warnings cannot prove which images were rendered. Each headless read reported 11 T525 metadata matches, with no DDS payload operation. See [metadata.tsv](metadata.tsv) and individual request tables.

The [warning ledger](warnings.tsv) includes each startup, playback and headless observation. Each x64 desktop retained seven warnings and one preference-type traceback. Each headless read had seven warnings including a separate missing preference call with a traceback. The 32-bit client logged a shutdown-command warning in both live games. It also logged SofDec 1060102 after score in m01 playback at line 139 and in m02 host play at line 206. No message 106 warning was recorded. No desync or fatal exit was observed.

The full installation matched the pinned 6,623 files before and after testing, including 6,418 content entries. All eight recording identities remained intact. All six guarded desktop stages preserved their private pre-launch state snapshots. Final shortcut deltas were zero and no desktop remained active.
