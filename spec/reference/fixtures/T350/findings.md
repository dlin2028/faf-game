# T350 · Six stock map loads failed before beat zero on sim-91

This is a read-only review of the closed T340 execution. No new match,
native reader run or game change was needed. The original partial audit
had stopped at a physical open with an empty operand. The revised
[method](method.md) counts that row separately and checks the rest of
each trace.

## Inputs and control

The [control measurements](relay.tsv) pin the verified 6,560-file sim-91
manifest and the local Relay Plain recording. The control used both
pinned x64 tools and the simulation archive from [T289](../T289/providers.tsv),
scfa-re `3478e1617c8d20e97d5ec1789c58b70ebf759406` and FAF 3840.
The engine read the installed packages in the declared order, followed by
the kit content and the private simulation mount. The stock trials used
the same reader and mount configuration with fresh profiles and no
stock map provider. Recording identities and reference endpoints come
from [T289](../T289/stock-results.tsv). The pinned installation, all six
opaque inputs and the staged tools were rechecked. Recorded launch settings
and retained output hashes matched. The original run recorded the final
input check as complete.

Relay Plain matched all 6,428 live states through beat 6,427, all 129
scheduled checks and 129 stored reports. The reader recorded two tail
states. Army 1 had victory at beat 6,397 and Army 2 had defeat at 6,345.
Both outcomes matched. Both logs counted 63 AI faults. This two-AI control
had zero player commands and provides no evidence of service play.

## Stock entry

All [six cases](stock.tsv) exited 4. The reader reported failure to load
the expected binary map, an ordered map worker start, path-not-found
warning and abort, zero beats and zero digests. No state, check or
registration rows were emitted. Every trace had 11 expected mounts,
9,157 named data operations, zero named map data files and one unresolved
open. The six unnamed operations remain unattributed. No named operation
used an unexpected physical destination.

This establishes a failed load in the measured independent installation.
It leaves the full physical audit incomplete. It cannot identify a simulation
divergence beat, prove where the unnamed opens went, or evaluate the six
stock outcomes. Stock play remains blocked at map load. The control is a
local consistency observation only. No lobby, replay exchange or complete
standalone certification follows.
