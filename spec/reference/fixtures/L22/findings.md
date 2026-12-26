# One stock recording reached playback with eleven checksum differences

The [ordinary reader](stock-result.md) stopped before the first tick. A separate, single-input [diagnostic reader](reader-integration.md) under scfa-re decoded the private vanilla recording, produced 586 consecutive states and returned **exit 1**. The [screened receipt](readback.json) records agreement only at beat zero. There is no compatible replay exchange.

## What ran

The operator verified the unchanged stock recipe and manifest, original executable and recording before and after the run. The recording passed the exact [L08 observation](../L08/observation.json), including both ordinary refusals. The development build used a fresh empty engine hook folder. Its one sidecar access read the replacement manifest. The startup log reported zero replacements, zero retained candidates and an empty mod list. The trace identified all expected mounts and no extra input roots. Operations reached ten of the seventeen archives and three SCMP_039 files. The terrain, save and script appeared in the trace. No read of the scenario file was required. The experiment supplies none of these files to players.

The native reader accepted the exact historical producer and decoded 2,025 header bytes. It loaded four armies at focus −1. The 3,778 distinct consecutively numbered registrations included 1,269 blueprints and 2,509 meshes by the engine's count. The recording contained 600 records including 583 unit advances. The driver published beats 0 through 585. Its final two publications extend past the last recorded advance.

## Three views of the reports

| Evidence | Observed |
| --- | --- |
| Recorded bytes compared independently with the computed samples | Twelve checks available, none missing or extra. Beat 0 agreed. All multiples of 50 from 50 through 550 differed. |
| Native stdout and warning log | Both named those same eleven mismatch beats. There was no report of a mismatch at zero. |
| Published desync lane | One event at each beat from 51 through 551 in steps of 50. No other desync event. |

The timings support the [dispatch prediction](reader-findings.md). Absence of a native mismatch at beat zero would not establish startup agreement on its own. The direct comparison establishes that one match.

## Commands and results

The 80,054-byte Sync dump contained 586 independently decoded frames with 75,366 payload bytes. The command lanes showed one addition and one update at 256, then one removal and one release at 344. This timing is consistent with the move following 255 advances. A self-destruct module loaded, but these observations alone do not establish which actor ran the callback or why the command disappeared.

The reader reported game over and no crash. Its verdict said the game had not ended. No positive GameEnded marker or army result appeared in any decoded Sync table. No live end or winner can be certified. The source recording ends on an advance and contains no EndGame command.

## Startup failures and limits

The engine emitted 18 warning records. Eleven concerned checksums. The other seven comprised three preference or profile notices, one prop-count notice and three script faults. The session initializer could not call GetPreference. Simulation initialization encountered an unknown d3d_textures prefetch type. An AI call later lacked ExecutePlan. A separate informational message reported a mesh declared in two ways. There is no attribution of the desync to one failure. Each warrants a separate control.

These results apply to the exact file, test executable and stock-only configuration. They cannot be used to start a stock recording from the player, accept arbitrary inputs, establish agreement on the independent provider or assert correct multiplayer behavior.

## Verify the evidence

Use the [observation procedure](observation.md). For a closed run, save `status.json` privately with the input preflight result under `before`, the exact `args(dir)` under `plan` and process `status`, `signal` and `error` under `status`. Save both process streams as stdout.txt and stderr.txt. After independent file checks, call `await inspect(project,stock,dir)` in [inspect.mjs](inspect.mjs) with the three absolute directories. It accepts this exact failure pattern. Compare the return value with the public [receipt](readback.json). Run `node --test spec/reference/fixtures/L22/*.test.mjs` from the project root for the data-free tests. They check synthetic failures and the screened receipt, without accessing the private recording.
