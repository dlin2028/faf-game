# Independent review of the T69 local producer

**Try the pinned server as an offline diagnostic. Retain the normal
producer and require independent playback.** In the constrained case the
ordering argument is credible. The new server has only one measured
natural end on two seats so far. Results for every capacity, the longest
match and other thread schedules remain open.

## Findings that changed the proposed run

| Finding | Consequence | Response |
| --- | --- | --- |
| The initial T69 checks accepted N ≤ E+50 | At E=49 they accepted 51 advances. At E=4075 they accepted 4,101. Both violate the actual ceiling. | The reviewed T69 revision checks Q+50 in both paths. [T73](policy.mjs) checks it independently. |
| The initial portable audit allowed an arbitrary replacement hash, deleted object identity or missing command pins | The tables alone could be taken to describe a different binary. | The revised T69 audit pins the summary. T73 also pins the actual receipt, ordered object list, gate header, two changed inputs, executable and ordinary tools. |
| T69 used a sibling of its script directory for build outputs | Running the original build script directly in the project would have put private artifacts under the fixtures tree. | The revised scripts require a private copy. T73 uses the original approved private binary only. T73 outputs must be outside the project. |
| The barrier flag has fewer guards than the experiment requires | A user could request other leads or use a match with non-AI control. | Generate all matches from the reviewed plan. Refuse any extra argument. Audit the roster, single source, command vocabulary, actual placement and closure. |
| A closure message precedes final teardown and replay close | Successful publication cannot certify that the final file contains the expected commands. | Require process success, closed recording identity, strict verification, actual report values and independent T51 outcomes. |

The first two findings came from offline mutations of copies of the
screened records in memory. The saved native measurements meet the
stronger bound. Restoring the original rejections and tightening the
checker changes no observed result. The revised audit rejected both
counterexamples and the three identity mutations. The normalized table
digests constrain unexamined columns too. Calling the internal audit on
an already parsed object bypasses the file-loading step. Always start
with the original loader for evidence from disk.

## Ordering and limits

The nine [public source identities](../T69/summary.json) matched the
local scfa-re files on review. The line numbers here refer to that
unmodified source under `src`. The [integration record](../T69/integration.md)
describes command intake and dispatch in more detail.

* In `moho/sim/SimDriver.cpp` 773–775 the dequeue counter starts at −1
  and the next issue and dispatch are 1. Lines 1017–1044 queue a nonzero
  digest before publishing its packet. Lines 1651–1678 and 1748–1755
  protect the queue with the driver lock, record the consumed beat and
  wake the issue worker. The added ceiling just before 1519 runs in the
  same locking discipline. The single process flag is set before this
  driver is created. It has no support for reconfiguration or independent
  policies in concurrent sessions.
* A scheduled packet B must be consumed before B+1 can issue. The check
  is already ahead of B+1 in the local command path. The recording must
  therefore have B previous unit advances at that report. At live end E,
  the server stops consuming packets. It waits for one pending publication
  while the driver can issue up to Q+50, where Q is the greatest multiple
  of 50 at or below E. That is enough for the advance carrying Q. The
  advance carrying Q+50 cannot issue before live consumption resumes.
  The original shutdown joins the workers before the server discards
  queued packets, in `SimDriver.cpp` 1236–1282 and `server/ServerMain.cpp`
  4232–4279. This reasoning assumes one fresh local source, contiguous
  dispatch and delivery in order. Any inconsistent report remains a
  failure regardless of the reasoning.
* `ServerMain.cpp` 3132–3138 sets issuance while paused. This matters
  because game-over sets the driver's busy flag. Lines 3978–4006 pump
  dispatch and take packets. A queue-presence check after E is sufficient
  only when nothing else consumes packets. A future implementation with
  another consumer, restored origin, different report period, network
  commands or several drivers needs its own design.
* The added 30-second deadline is polled between dispatch calls. It
  cannot interrupt a blocking dispatch, a lock acquisition or teardown.
  The wait also lacks the main loop's explicit driver-failure and stop
  signal branches at 3498–3505. A publication observed before rechecking
  the deadline can still produce the marker. The parent watchdog remains
  necessary. Keep failures and never present this as a hard wait bound.
* On timeout after an already-ended game, the server can print a normal
  game-end banner. Lines 4301–4332 write the error to the result, test
  the end flag first for the banner and then return a failure for the
  error. A successful marker with a nonzero process exit also fails.
  The server samples elapsed time at 4189 before the new wait. Pending
  records the queue's initial condition only. It cannot measure an
  actual sleep. Keep per-process elapsed time separate from game time.
* The default server play limit is 240 minutes at 1412 and 3481–3485.
  It is shorter than A29's external six-hour limit. All other external
  timeouts are two hours per process. Keep both mechanisms unchanged.
  Concurrent load, cold caches and the issue ceiling may alter elapsed
  times and tail lengths. Paired correctness comparisons cannot isolate
  a speed effect on this workstation.

## Build and material boundary

The [build helper](../T69/build.mjs) consumes a local Ninja Release tree,
two specific translation units, exact line anchors and the available
compiler and linker. The recorded object list includes 864 ordered input
names and hashes, with two replacements. The compile database and Ninja
file constrain the command recipe. They do not establish a fresh
reproducible build from source alone. Responses can depend on local
headers, precompiled headers, libraries, paths, compiler environment and
debug information. Link-library contents are not individually covered by
the object digest. Treat these files as trusted local build inputs. A
different build needs its own approval and receipts. The explicit local
pin override in T69 is for a distinct experiment and is absent in T73.

The source notice in scfa-re `LEGAL.md` identifies contributor-written
code as AGPL-3.0-or-later and describes the reconstruction boundary.
The [project evidence policy](../../rights.md) separately limits the
handoff. A patch generator still describes a modification to the engine.
It gives no clearance for the binary, build tree, libraries or private
inputs. Keep modified source copies, object inventories, response files,
executables, absolute paths and native results private. Preserve the
matching source and build recipe for any later review. No distribution,
service launch or licensing conclusion is part of these tests.

## Recommendation

| Scope | What this supports | What remains open |
| --- | --- | --- |
| Exact private producer, flag enabled, maximum-seat AI on sim-30 | A separate 54-case comparison with the full ordinary verifier | Native results, throughput, failure handling under load |
| Production default | Keep existing behavior | Review all paired results and tool provenance before any change |
| General engine feature | Prefer an explicit per-driver policy, verified period, origin and source mode, with cancellation-aware waiting | Other starts, humans, restores, peers, shutdown and progress guarantees |

The offline tests exercise the validators and a synthetic request through
the real ordinary strict evaluator. They provide no native launch,
dispatch timing or game-end evidence for T73. The [run instructions](run.md)
define how to collect that evidence without altering any prior result.
