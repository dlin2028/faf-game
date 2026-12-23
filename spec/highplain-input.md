# High Plain input

The private driver accepts one selection and one order per local datagram. Only the player process receives this socket. The engine sends its normal commands over the native game link and records them for replay.

## Launch

1. Give each player an independent `AF_UNIX`, `SOCK_DGRAM` socket pair.
2. Pass one endpoint to the headless process with `pass_fds`. Set `SWITCHYARD_FD` to its file descriptor.
3. Set `SWITCHYARD_HIGHPLAIN` to the same absolute file path used for `--live-match`. Unset `SWITCHYARD_SKIRMISH`.
4. Pass `--extra-map /absolute/path/to/highplain`. The scenario must use `/maps/highplain/highplain.scmap`.
5. Replay with the same map mount and checksum period. Playback needs no input socket or live match variable.

## Local packet

Pack the header with Python `struct.pack("<IIIffI", op, len(ids), target, x, z, option)`. Append one little-endian unsigned 32-bit integer for each native unit ID. Send the entire packet as one datagram.

| Field | Accepted values |
| --- | --- |
| op | 0 Move, 1 Stop, 2 Patrol, 3 Attack, 4 Build, 5 Train, 6 Rally, 7 Automation, 8 Guard |
| count | 1 to 128 distinct owned units. Zero is available for global scenario commands only. |
| target | Native entity ID below 2²⁴, or 0xffffffff for no target. Zero is a valid target. |
| x, z | Finite float32 coordinates from 0 through 2048 |
| option | Map-defined unsigned integer below 2²⁴ |

The 24-bit limit keeps integer fields exact in the engine's float32 Lua state. A contact ID from a fog-of-war view cannot stand in for a unit ID. The driver ignores malformed datagrams and rejects the whole selection if any ID is repeated or belongs to another seat.

## Dispatch

Operations 0 through 2 replace the selected units' orders through `ISTIDriver::IssueCommand`. The remaining operations use `ISTIDriver::LuaSimCallback` with the fixed name `HighPlainOrder`. For this name and mounted scenario only, the native dispatcher imports `/maps/highplain/highplain_orders.lua`. Every other callback retains its original module.

The map exports `DoCallback(name, args, selectedUnits)`. The argument table contains `op`, `x`, `z`, `target` and `option`. A missing target becomes -1. An omitted selection becomes nil. If selected units disappeared before dispatch, the list can be empty.

Derive authority from `GetCurrentCommandSource()`. The source and `unit:GetArmy()` are both one-based. The first two armies belong to sources 1 and 2. The driver checks the engine's source permissions and surviving units' ownership before dispatch. The map must still validate the source, selection, targets, production options and costs. It must define which commands work without a selection. Neither the packet nor the callback supplies a script path or script text.

## Verification

Run `python3 -B tests/highplain_input.py` after building the driver. The test creates a temporary two-seat map with standalone Switchyard units. It sends all nine order types, invalid packets and a mismatched launch. It compares the two live digest streams with both replays and checks the callback arguments, source identities, selections and an actual rally movement.

This small test exercises the input path. Its scenario logs the production and combat requests without implementing those game rules. Its timed end cannot establish a High Plain combat result.
