# T762 · Both local seats issued commands

The original 32-bit guest and host each issued **Stop** through
the verified game view. Both native files in each game contain
the Player's Move and the peer's Stop on their own commanders.
The same keys sent to the outer frame in a third game produced
no Stop. The frame game is a negative control.

| Trial | Player | Peer input | Move | Stop | Finish | End |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| m01 | Host | Guest view | 137 | 139 | 277 | 435 |
| m03 | Guest | Host view | 137 | 142 | 277 | 435 |
| m02 | Host | Guest frame | 136 | absent | 277 | 435 |

[Command positions](games.tsv) use prior advance counts. At 277 the
Player deliberately requested commander self-destruction. In every
game the Player lost at completed beat 353 and the opposing army won
at 405. Both seats reported the same results and end, reached score
and closed normally. All six [recordings](writers.tsv) are distinct.
Each pair's native command regions matched byte for byte, including
[both reports](checks.tsv) at each of nine scheduled beats.

The [four clean headless reads](readers.tsv) of each pair used both
files on both providers. All twelve reads agreed within each game.
They covered 5,232 live states, 24 later states, 108 scheduled checks
and 24 army results. The two view games alone account for 3,488 live
states, 16 later states, 72 checks and 16 results. The first divergence
in the requested order is the missing Stop on m02. No simulation
divergence appeared. Each desktop had seven warnings. The Player
logged one traceback and x86 none. Each clean read had seven warnings
and one traceback. No errors or desyncs were observed.

## Reproduce

Use the [keyboard procedure](../../../changes/2027-01-02-x86-keyboard-order.md)
with the [sim-129 inputs](../T688/inputs.tsv) and the Player's existing
[selection, Move and finish](../T688/move.steps). Keep this version to
isolate the peer input change. This was a local controller test with
no sign-in, an isolated private runtime and the same generated field
in separate locations. The original peer bound UDP to all interfaces.
The controller addressed both test processes on this computer.

Use [the recorded messages](keys.tsv) as observations of the input
path only. Their offsets are milliseconds on the sending process's
stopwatch. Code 188 is comma, 83 is S, 256 is key down and 257 is
key up. Preserve the view vs frame distinction. Verify the commands
from both unchanged files with `compareSyrtisStop` in
[peer-control.mjs](../../../../tools/peer-control.mjs), passing host
bytes, guest bytes, the independent end and the Player role. m02
must fail this check and pass only the earlier one-seat comparison.
All three pairs must fail the two-Move comparison.

```powershell
node --test tests/peer-control.test.mjs tests/neroxis-keyboard-stop.test.mjs
```

Stop on a stationary commander establishes authority and command
delivery. It cannot show movement or a tactical effect. Neither
a live service match nor opposite desktop playback is included
in these counts.
