# Two completed FAF 3840 reference matches

**The installed 32-bit FAF client and the pinned x64 desktop each hosted and joined on SCMP_012. Each then played the other writer's intact recording through both results and the score screen.** Both sides had original data and used the automatic local controller. This verifies a local control on one machine. It leaves [standalone cross-play, the existing service and exact live equivalence](../../../GOAL.md#acceptance-criteria) open.

## What happened

The [protocol](README.md) uses no additional map. Both desktops selected game version 3840 and commit `d0f37b8a19aa1e6986edbe009a43652a25b37ab6`. The x64 live log attributed the version to game data and the 0x1F fixes to game version. The x64 readers instead attributed the version to the recording. No launch override supplied the fixes. Each game had two human players and two nonplaying civilians. The only player action was one delayed commander self-destruct. It came from the x64 player each time.

| x64 role | Seed | Order after advances | Defeat and victory in reader Sync | Reader end | Last command advance | Paired checks |
| --- | ---: | ---: | --- | ---: | ---: | --- |
| Host | 64811925 | 102 | 1 lost at 177, 2 won at 229 | 259 | 269 | 6 through 250 |
| Guest | 125442857 | 100 | 2 lost at 173, 1 won at 225 | 255 | 264 | 6 through 250 |

In each game the [controller events](events.tsv) include admission on both sockets, both launches, the same two results per process, stats, end and ordinary exits. The sequence is the order observed across sockets, which can differ from event time in either process. Port and address values are placeholders. Only the byte count of each stats message is shown. The installed client bound its assigned UDP port on all interfaces. The test addressed the other peer over loopback and sampled socket ownership. It did not capture all traffic or verify ICE, service admission or isolation from other machines.

## What the recordings establish

The [paired evidence](cases.json) identifies each file, header and command region. Each pair had different file hashes. Six tables differed in entry order. The decoded fields, typed keys and command bytes agreed. Source 1's check at 50 in the host trial followed 54 advances. The other source's check for the same tick followed 50 advances. Pair on source and tick before comparing values.

All four fresh headless readers finished with no mismatch or crash. In each game they computed the same six digests as both recorded sources. The [published states](states.tsv) agreed across all 262 or 258 reader rows, including two rows beyond each reader end. The raw Sync and lane files also matched within each pair. The army result beats in the table come from those Sync frames. No independent observation supplied an exact live terminal beat on the installed client.

Each desktop replay showed two recorded GameEnded notifications, one from each source, and the expected results and score receipt. The installed peer last logged game times of 26 and 25 seconds. Moderator messages are opaque records of the earlier game. A desktop UI result is weaker evidence than an independently computed per-beat comparison. All eight desktop sessions logged file-move warnings with empty paths, five per x64 process and three per installed process. No input digest changed. All eight exited zero. The 26 checked reference inputs were unchanged after the trials.

## Recheck

Run `node --test spec/reference/fixtures/L27/evidence.test.mjs tests/peer-control.test.mjs` from the project root. The tests rebuild the Windows state and digest text streams, including their final CRLF, and compare each SHA-256 with both readers. These are consistency tests on the supplied evidence. They cannot rerun a private native trial. An authorized assessor with the private files can repeat the [paired inspection](compare.md) using `node tools/peer-control.mjs HOST_FILE GUEST_FILE END_BEAT`. Keep the two original input hashes and the independent reader end with the report.
