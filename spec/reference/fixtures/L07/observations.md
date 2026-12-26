# Reconstructed launchers, lobby and playback

**Two separate spec-only installations completed one match on Silence Ridge.** The same Windows machine ran both unmodified scfa-re processes. The host used a freshly assembled second copy and the guest used the earlier accepted installation. Both used the [reconstructed LAN command](../../../reproduction/lan.md) and the pinned desktop executable. Each installation's own client read the recording made on the other one.

| Evidence | [First attempt](01.json) | [Coordinated attempt](02.json) |
| --- | --- | --- |
| Independent installation | 6,467 members per client | 6,467 members per client |
| Seat assigned | No | Yes, before launch on both peers |
| North and South client exits | Both abnormal | Both zero |
| Recordings | Partial host file, guest absent | Two intact recordings |
| Result | No game between peers | North won |
| Strict playback comparison | Ineligible | Pass |

## Failure before the joint match

The first guest spent 18.137 seconds between launcher start and its native request. The host request preceded the guest request by 26.716 seconds. The host started without the guest. The guest entered its online launcher and reported checking the engine release list. Both logs indicate automatic sign-in was off. The monitor caught a non-loopback TCP endpoint. Both controlled processes were terminated after their exit allowance. No client update was applied. Both installation checks succeeded afterward. The failed trial is retained. Loopback game settings alone cannot guarantee that a failed connection will stay offline.

## Evidence for attempt 02

The [readiness gate](../../../reproduction/lan-readiness.md) held both launchers until their file checks finished. The host then bound a loopback game port and the local discovery port. Only then was the guest released. Each native client issued one move. South moved at 100, North at 110. South requested self-destruct at 138. Both live logs report South's defeat at 213 and North's victory at 265. Both sent the game-end notification. The final statistics were at 291. The three system hotkey settings matched the baseline on exit in both attempts.

Both writers recorded 300 advances and the same command bytes. Their headers differed in serialization order for five tables. Decoded setup matched, including seed 18261046. Each recording held all 12 checksum reports from the two players. Seven arrived at the sampled beat. Both independent readers reached game end at 295 with six scheduled checks, zero native mismatches and 298 identical state rows. This includes two rows after game end. The ordered registration files had 5,334 entries each. The two trace audits matched on all access counts. They found seven companion packages with positive reads, 15 packaged Lua scripts, eight metadata probes, 14 provider files and five generated meshes. Each live client reported ten warnings.

These tests demonstrate host, join, play and cross-reading by the two project installations under the stated settings. They leave two-computer delivery, an unmodified FAF 3840 peer, service integration, stock maps and all untested replay cases open.
