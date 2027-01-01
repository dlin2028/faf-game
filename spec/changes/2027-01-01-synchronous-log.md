# T654 · Finish the engine log before the headless process exits

## Failure

Two fresh sim-126 attempts at the T641 industry batch stopped with
a missing end marker. On the first, `industry-advance-shield-p`
ended mid-row at tick 2,660 in a 3,100-tick trial. The next attempt
finished that case but cut off `industry-advance-air-p` at tick 2,700
in a 3,200-tick trial. The four state, check, view and entry files
for each failed trial matched its sim-125 counterpart byte for byte.
The process still exited successfully. Preserve both failures.

## Diagnostic option

Pinned scfa-re 3478e1617c8d20e97d5ec1789c58b70ebf759406 implements
`/logsync` in `src/moho/app/IWinApp.cpp`. The usual log uses a
background writer. The headless exit in `src/headless/HeadlessMain.cpp`
flushes C streams before immediate process termination. An outstanding
background write is a possible explanation for the missing log suffix.
Do not assume the race was observed directly.

Support synchronous file logging for a fresh diagnostic candidate run
with this engine. Keep its log destination and all simulation options.
Change only the logging mode and record the exact argument list. Use
the pinned binary, the same map, seed, script, order stream, provider,
tool pins and checked recording. Preserve the previous launch records.
No log or diagnostic can be spliced into a different run. Require the
last event at the declared tick, a complete event sequence and the same
ordinary and observed live behavior. Do not retry silently, filter a
missing marker, relax a check or replace an earlier receipt.

## Reproduction

Freshly rerun the eight industry recordings and compare to their
unchanged earlier recordings. For each cut log check the exact prefix
up to truncation. Require both complete marker streams, matching live
state and check digests, view and entry order and outcomes. Recheck
all tool and script identities. Preserve post-playback
differences separately. Test the missing end row as a negative control.
The logging switch may affect wall-clock duration and shutdown counts.
It does not change the acceptance rules.
