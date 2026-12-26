# Assignment reached the normal guest callback

Two private trials used the same executable with SHA-256 `dd4d992813d0012bdbf18d395268d6c2bb65a286af071e8ef649bd95f5713cf9`. The synthetic controls compiled before either run. The added single-use listener accepted only the measured guest identity and empty AI personality on the chosen host connection.

| Trial | Host | Observation |
| --- | --- | --- |
| 22 | sim-29 | With mappings disabled the host received both original requests. The guest delivered GameInfo, CPUBenchmark, SlotAssigned and CPUBenchmark. No additional listener armed. |
| 23 | vanilla | After both original application requests were translated, the guest sent its reverse list. It accepted one 158 with the 197-byte shape and called the normal DataReceived operation. The application reported SlotAssigned from the expected host. No further requests or GameInfo were seen. |

Each peer reported the other's list, both pairs exited normally and the final accessibility differences were zero. A background path warning occurred in both cases. The same-build recording test continues to show that the warning alone does not establish a lobby failure. No launch was attempted. Receiving the callback does not establish application state. [Inspect the displayed guest list](../L15/README.md) before concluding that the slot was adopted.
