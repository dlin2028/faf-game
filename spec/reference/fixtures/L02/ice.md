# Private two-seat FAF adapter test

**Loopback alone cannot carry the peer link with either checked release.** Both versions of ice4j reject loopback before they check the allowed address list. The game can still use loopback for its GPGNet control socket. A successful control connection would leave multiplayer unverified.

| FAF release | Runtime and license | ICE dependency and rejection |
| --- | --- | --- |
| [3.3.16](https://github.com/FAForever/java-ice-adapter/releases/tag/3.3.16), used in `scfa-re/docs/NETWORK_COMPARISON.md:501` | Java 25 with JavaFX, [MIT](https://github.com/FAForever/java-ice-adapter/blob/3.3.16/LICENSE) | [3.0-66-g1c60acc](https://github.com/FAForever/java-ice-adapter/blob/3.3.16/ice-adapter/build.gradle#L32), [address check](https://github.com/jitsi/ice4j/blob/1c60acc/src/main/java/org/ice4j/ice/harvest/HostCandidateHarvester.java#L464-L479) |
| [3.4.2](https://github.com/FAForever/java-ice-adapter/releases/tag/3.4.2) | Java 25 with Swing, [MIT](https://github.com/FAForever/java-ice-adapter/blob/3.4.2/LICENSE) | [3.2-25-g05f5c66](https://github.com/FAForever/java-ice-adapter/blob/3.4.2/build.gradle#L27), [address check](https://github.com/jitsi/ice4j/blob/05f5c66/src/main/java/org/ice4j/ice/harvest/HostCandidateHarvester.java#L279-L298) |

The standard Windows FAF Client install paths contained neither `natives/faf-ice-adapter.jar` nor `jre/bin/java.exe`. Installed-program metadata showed no matching client or Java runtime. The command search path contained no `java.exe`. This check excluded game files and private client data. The adapter reviewer did not run a game or adapter. See [the separate direct-loopback trial](README.md).

## What the supplied test exercises

`scfa-re/tools/scenarios/2p-legacy-jar.yaml` assigns seat 1 to the original executable and seat 2 to the test build. It uses `contract` mode, `auto` lobby, `SCMP_009`, and `init_fafdevelop.lua`. Each seat gets a separate Java process, RPC port, and GPGNet port. The local director sets the lobby mode and issues host, join, and peer RPCs. An in-process bus relays ICE messages. The scenario checks both launches, legacy notices, and no detected crash or desync. It does not verify end results or the reverse roles. See `tools/seat/contract.go:95-195,259-349`.

## Why the stock scenario cannot guarantee privacy

- Even with `noTurn`, `tools/launcher/launcher.go:447-469` supplies a non-nil list. `tools/seat/contract.go:185` calls `setIceServers`. Both [3.3.16](https://github.com/FAForever/java-ice-adapter/blob/3.3.16/ice-adapter/src/main/java/com/faforever/iceadapter/ice/GameSession.java#L106-L114) and [3.4.2](https://github.com/FAForever/java-ice-adapter/blob/3.4.2/src/main/java/com/faforever/iceadapter/ice4j/IceServerRegistry.java#L20-L53) add public STUN hosts to an empty list.
- Both [3.3.16](https://github.com/FAForever/java-ice-adapter/blob/3.3.16/ice-adapter/src/main/java/com/faforever/iceadapter/IceOptions.java#L56-L59) and [3.4.2](https://github.com/FAForever/java-ice-adapter/blob/3.4.2/src/main/java/com/faforever/iceadapter/config/IceOptions.java#L63-L66) default to a public telemetry WebSocket. The game's `/notelemetry` affects only the game. `tools/launcher/launcher.go:429-444` applies `exeArgs` only to non-JAR adapters.
- `tools/seat/jarbridge.go:121-153` rewrites game endpoints and leaves ICE unchanged. `tools/seat/seat.go:464-474` can write preferences outside the run directory. The scenario alone provides neither network nor profile isolation.
