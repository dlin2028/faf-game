# L04 · Local pair

Use two unmodified copies of the pinned x64 desktop binary and the same standalone installation. This checks the direct lobby on one computer. Track the [FAF service requirement](../../../GOAL.md#acceptance-criteria) separately.

## Host and join over loopback

The pinned engine's `src/moho/app/CScApp.cpp` selects the direct lobby before the legacy controller. Its `src/moho/ui/IUIManager.cpp` dispatches the lobby command on the UI thread. Give each process a private profile, preferences, log, vault and cache. Set `SCFA_NET_LOCAL_ADDRESS=127.0.0.1` on both test processes. Choose a free UDP port in place of `P` below.

Start only the host. Supply the scenario folder as the final host argument, including its revision. A map shortcut uses a different interface and requires a complete virtual scenario filename.

```text
/hostgame UDP P North Trial relay_plain.v0001
```

Check that the host owns the requested loopback game socket and remains ready. Record any separate wildcard discovery bind on port 15000. Do not broadcast, discover other players or start a guest on an unverified endpoint. If the host exits or the game socket uses another interface, record the first failure and stop. Otherwise launch the second process with the actual port.

```text
/joingame UDP 127.0.0.1:P South
```

## Compare the clients

Check actual admission, persisted lobby state, the selected map and the agreed rules. If the game starts, retain each client's untouched recording separately. Require matching initial positions, settings, checks and outcomes, a command from each client and a fresh native reader for each recording. Keep the [statistics sample](timing.md) distinct from the game end. Use an ordinary exit for bounded observation. A test stopped at a cap cannot establish natural victory.

For the earlier control on the private host, the player constructor supplied Human true, Civilian and Ready false, an empty AIPersonality, a PlayerName string, Faction 5 and PlayerColor, ArmyColor, StartSpot and Team all 1. The constructor supplied no OwnerID. The admitted same-build guest supplied 22 fields. Do not insert these observed fields for a different client. The [original measurement](https://github.com/dlin2028/faf-game/blob/e31c0fedb789a9d24244cf0cefc385b761f2a74c/spec/reference/fixtures/L16/findings.md) gives the observer identity and comparison.
