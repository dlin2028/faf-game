# Recording checks before teardown

The [new producer](build.mjs) changes command pacing and the server's close condition behind `--strict-local-reports`. It leaves the check calculation, command payloads, sink, replay reader, AI and game rules unchanged. Only a fresh local AI game with one command source, origin zero, a 50-beat period and ordinary server timing is within this experiment. The flag stays off by default.

## Where the clocks differ

The line numbers below use the original files under `src` of scfa-re revision `3478e1617c8d20e97d5ec1789c58b70ebf759406`. The [source hashes](summary.json) identify the files read in this experiment.

| Stage | Source | Effect |
| --- | --- | --- |
| Open | `moho/sim/SimDriver.cpp` 773–775, 1319–1332 | Initial sync is beat 0. The first dispatch and issue counters start at 1. |
| Calculate | `moho/sim/SimTick.cpp` 924–947 | Close the scheduled digest into a 128-slot ring, advance the simulation counter and publish the packet's beat. |
| Queue | `moho/sim/SimDriver.cpp` 1017–1044, 1051–1072 | The dispatch step updates states, then syncs. A nonzero digest enters the marshaller before its packet enters the queue. |
| Local intake | `moho/net/CClientManagerImpl.cpp` 428–437, 769–781, 1105–1121 and `moho/net/CLocalClient.cpp` 51–56 | The digest and future advance requests enter the same local command path. |
| Drain | `moho/net/CClientBase.cpp` 260–311, 547–587, 681–691 | The local pipe preserves order. One queued advance may cover multiple beats. Pending commands behind it must wait for a subsequent dispatch past its boundary. |
| Record | `moho/net/CClientManagerImpl.cpp` 1449–1488 and `moho/misc/CDecoder.cpp` 143–153, 285–301 | Dispatch messages before one unit advance. The decoder writes raw commands and flushes on the advance. |
| Consume | `moho/sim/SimDriver.cpp` 1651–1678, 1748–1755 and `server/ServerMain.cpp` 3980–4030 | The main loop takes one packet and writes live samples. Dequeue advances the pacing clock and wakes the issue thread. |
| End | `server/ServerMain.cpp` 4172–4189, 4232–4233, 4279 and `moho/sim/SimDriver.cpp` 1236–1282 | An end marker or cap stops live consumption. The local driver joins the workers before the final shutdown sync. That sync cannot drain a pending command through a later advance. |
| Read | `headless/ReplayRunner.cpp` 1299–1328, 1433–1476 and `moho/sim/SimChecksum.inl` 173–197 | Native playback samples its own simulation and stops on its game-over packet. The reader's computed samples and the reports in the file are separate observations. |

The manager serializes pipe operations. The timing problem is the relative order of issue, dispatch and consumption. A missing final report need not imply a lost disk flush. The live server can see the digest even while earlier advance requests stand ahead of the report in the pipe. Conversely the simulation can complete the next scheduled beat before the server takes the terminal packet. Another issued advance can then carry that next report into the file.

## Why pacing alone is insufficient

The server defaults to 150 ms and sets local lead and automatic lag adjustment to zero. See `server/ServerMain.cpp` 169–171, 1420 and 3132–3138. In `moho/sim/SimDriver.cpp` 1401–1418 and 1484–1535, issue depends on elapsed time since the last dequeue, the requested rate and lead. The catch-up ceiling is 99 beats and the queue check applies before issue. Neither pins the next advance to the next check.

For example, at a rate setting of +10 a beat takes 10 ms in the pacing formula. After consuming 49, an elapsed 21 ms can make 50 and 51 due together even with zero lead. This example describes a permitted schedule. The original recordings do not contain stall timestamps. A longer unconditional wait can let an extra report through, while immediate shutdown can strand a necessary one. Changing the check period, extending the reported interval or counting reader-only values would change the test.

## The two changes

1. Immediately before control reaches the issue branch at `SimDriver.cpp` line 1519, cap the ordinary issue horizon by the first multiple of 50 strictly above the most recently **dequeued** beat D. Before the first packet, allow no advance. When the next issue would exceed that bound, retain the normal event wait instead of spinning. Every dequeue signals that event.
2. In `ServerMain.cpp` after the live loop and before teardown, a clean result or explicit cap waits for a nonempty sync queue. Use `HasSyncData`, which takes the driver lock. Pump `Dispatch` when needed for interlocked mode. Do not pop this next packet. A 30-second deadline reports a server error and no success marker. The parent process watchdog still applies. The ordinary close path and live end beat stay intact.

The `T69 closure` marker records the end beat and whether the queue was initially empty. A value of one records that observation. It does not measure elapsed wait time.

## Ordering argument

Let I be the last issued advance, S the last completed dispatch and D the last packet dequeued. For a check beat B, the issue ceiling is at most B until the server takes packet B. Completion of dispatch B queues the real check before B can be dequeued. The first issue beyond B therefore follows that check. Local dispatch writes the check with exactly B previous unit advances and then writes advance B+1. Beat zero follows the same ordering through the opening sync.

At the end E, let Q be its last scheduled beat. No packet after E is dequeued. The final issue ceiling is Q+50. Waiting for another publication guarantees completion of E+1 and therefore delivery through Q. Remaining work can drain only as far as Q+50. A report for Q+50 would need an advance at Q+51, which cannot issue. Thus E+1 ≤ N ≤ Q+50, within the existing strict range E+1 through E+99. Zero report lag meets the 0 through 127 window. At E=49 the ceiling is 50. At E=50 the ceiling becomes 100 and the next dispatch carries 50. The producer never edits, filters or appends a command after recording.

This argument assumes forward progress, one local source and the unchanged FIFO behavior above. The [tests](gate.test.mjs) check the ordering inequalities across every end residue over five periods and reject invalid or missing receipt data. The native experiments establish behavior for the tested inputs. They do not exercise every thread interleaving, nonzero origins, forced timeout or failure to write a file. The reader and strict checker remain mandatory.

## Product integration

Keep this an optional local diagnostic. A general implementation should store the policy on the driver instance, validate the active period and zero origin before play, and reject any unsupported session before starting. This private binary uses one process-local flag set before driver creation. It has no peer negotiation or compatibility policy. Its use here is limited to the exact local launches in [the runner](native.mjs).

Use a separate tool identity for any new producer. Before changing defaults, repeat all 54 cases including the extended A29 limit, retain existing and new failures separately and compare all common live samples, outcomes, warning categories and shutdown rows. Measure throughput and completion waits separately. The new check boundary may reduce speculative work at the expense of throughput. This experiment makes no performance claim.
