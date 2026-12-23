# High Plain on a trusted LAN

I wrote `tools/war_lan.py` and `tests/test_war_lan.py`. The separate `synthetic/fixture` and `synthetic/check.py` files are private protocol tests. They emit invented records. They do not simulate combat or establish a real game result.

The launchers use the same match configuration, pace, SCMap and Lua files. Each launcher owns one command channel and a private browser. The existing one-time invitation authenticates setup. Setup is unencrypted. Only the native engine sends player orders to the opposing simulation. The setup link carries fingerprints, native endpoint details and a final confirmation. It carries no replay, installation path, map, scenario data or input files.

## Interfaces

- `faf-game/spec/highplain.md` (252aeea669be), `faf-game/spec/field.md` (543fc6450535), `faf-game/spec/field-feed.md` (832ecac40f99) and `faf-game/spec/peers.md` (d9d1be955041) define the two-seat contract. The identifiers are SHA-256 prefixes.
- `faf-game/spec/independence.md` defines the source boundaries.
- `faf-game/tools/lan.py` and `faf-game/tools/skirmish_lan.py` supply the invitation, candidate validation, handshake and fingerprint format.
- `faf-game/tools/play.py` defines private portal URLs and verdict delivery. `faf-game/tools/highplain.py` defines the file names in the common map.
- `.audit/interop/commands/tools/highplain.h`, `.audit/interop/commands/tools/startup.cpp` and `.audit/interop/commands/tools/seat.cpp` identify the mount and input contracts.
- `.audit/interop/launch/tools/war.py` supplies profile selection, the process and input lifecycle, and local replay verification. `.audit/interop/verification/tools/fieldlog.py` specifies the shared evidence fields and disk trace checks.

I did not inspect the installation, its private compatibility data or older work. Each profile passes through the same local verifier before result exchange.

## Checks

From the integrated project, run `python3 -m unittest discover -s tests -p test_war_lan.py -v`. The tests cover two independent launchers with incompatible seeds, differing evidence, profile differences and map changes. Set `SWITCHYARD_TEST_HIGHPLAIN=1` to include the independent native battle when its private runtime is available.

I ran four protocol tests. I also ran the private synthetic pair on loopback, once with matching evidence and once with a changed East playback digest. Both HTTP seats withheld the result on the changed playback. I left the native battle test to the integration owner.

West can use `python3 tools/war_lan.py --host 127.0.0.1 --mode bots --pace 0 --seed 436 --no-open`. East uses `python3 tools/war_lan.py --join "$invite" --mode bots --pace 0 --seed 436 --no-open`. Use the printed one-time invitation on the same trusted network. For a mixed test, append `--install ../game` only on the seat using that local installation. For separate machines, use the host's private IPv4 address.
