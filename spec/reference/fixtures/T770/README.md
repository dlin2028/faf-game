# T770 · Native replay exchange after commands from both seats

The two [T762 view games](../T762/README.md) produced four recordings.
Each desktop played the other writer's unchanged file through score.
The original 32-bit application issued Stop once as host and once as
guest. Both it and the x64 Player saw the Player lose after the
deliberate finish. The frame control lacked Stop and was rejected
for both writer files before playback.

| Player | Stop from | Move | Stop | Losing army | Winning army | End in clean reads |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Host | Original guest | 137 | 139 | 1 | 2 | 435 |
| Guest | Original host | 137 | 142 | 2 | 1 | 435 |

## What was observed

All four [opposite desktop reads](desktop.tsv) reported the same
[ordered observations](events.tsv) within each game. Both observers
reported the loss, then the win. The winner's end notice preceded
the loser's. Score followed all six notices. There was no forced
closure or detected error. Each original application read had six
warnings. Each Player read had seven and one traceback. The original
reader showed 43 seconds. Its exact states, selected fixes, check
values and result beats remain unobserved.

The [eight installed readings](installed.tsv) covered 3,488 live
states, 16 later states, 72 scheduled checks and 16 army outcomes.
The two [sim-132 installations](../T744/verification.tsv) reproduced
the states, computed checks, lane counters, synchronization streams
and registries of both [earlier providers](../T762/readers.tsv).
No first divergence appeared. The four desktop reads used the original
local test setup with the sim-129 Player. These tests used a private
controller and a prearranged map on one computer. They leave ordinary
FAF lobby delivery and service replay exchange open.

## Repeat

Follow the [mixed-order procedure](../../../changes/2027-01-02-mixed-order-exchange.md)
and check each [native recording identity](../T762/writers.tsv).
Use the original Player role even when the writer was its opponent.
Run each command for each writer in that game, using fresh output
directories and the [relocated installations](../T744/README.md).

```powershell
node tools/compare-replay.mjs syrtis-stop 435 host two-seat $M01 $Player $Moved $First
node tools/compare-replay.mjs syrtis-stop 435 guest two-seat $M03 $Player $Moved $Second
node --test tests/peer-control.test.mjs tests/neroxis-stop-exchange.test.mjs
```

A comparison checks the selected producer, role, timing, authority,
recorded checks, both installations and their playback outputs.
The separate local desktop observations require both applications.
The test above checks their screened records.
