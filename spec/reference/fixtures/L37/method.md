# L37. Compare live simulation logs with both players' reports

The [custom room](../L36/method.md) produced two games with results
from both sides. Independently recomputing their recordings cannot
recover a missing live state. Can the ordinary desktop log the
simulation on every live beat, with matching reports at every scheduled
beat? Use a **new** series. Never credit it to the unlogged games.

## Observable values

The [pinned engine](../../../FAF3840.md#system-boundary) can write a
per-beat log in the simulator. Pass `/synclog` and an empty private
absolute directory, then `/con` and `sim_KeepAllLogFiles=1`.
Use a separate directory for every process. Without retention the
[good logs age out](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimSyncData.inl#L153-L187).
Keep the standard period of 50. The [final checksum](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L924-L947)
is zero off schedule. Zero provides no comparison of the intervening
states. The [tick marker](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L1620-L1632)
need not occur on a non-advancing beat. Keep the native beat number,
file index, simulation tick and last result time separate.

Capture each complete file privately. Record the beat header, exact
bytes, tick marker if present, ordered army and dirty entity blocks,
available motion and health rows, final checksum and later suffix.
Count missing, extra, repeated and incomplete records. Distinguish
empty files opened for the next beat. Keep the rules trace separate.
Compare raw bytes before comparing individual fields. Do not infer
unseen properties from a printed value or substitute a projected
digest for a complete state. These logs and their paths stay private.

## Controls and launch order

1. Use a closed [L36](../L36/method.md) recording with known outcomes
   and a clean ordinary headless read. Verify all inputs as in [L34](../L34/method.md).
   Replay the same bytes once on the opposite desktop with logging
   and then in the pinned headless reader with logging. Check uptake
   of the switches, identities, results and exact schedule against
   the unlogged reader. Require the logged headless reader to reproduce
   its unlogged states, checks and result frames. Check terminal tails
   separately. Keep the diagnostic switch out of the release launcher.
2. With a successful control, repeat both L36 custom room directions.
   Use the same two installations, fresh profiles, mode zero,
   no automatic allocation, ordinary controls and endpoint guard.
   As in the two completed custom matches use the observed `GameFull`
   to start the ready delay on each side. Independently require an
   actual peer connection on both sides and the observed seat setup.
   Preserve any failed benchmark. Separate its own logs from the
   actual session by their setup, lifetime and independent receipts.
   Never supply an alternate map or benchmark score.
3. Apply all L36 controller and recording checks. With both desktops
   closed, recheck all files before reading the recorded inputs.
   A concurrent keyframe file is an unexpected file. Keep any failed
   check and never remove it or relax the inventory. For each writer,
   replay its untouched recording on the opposite desktop, then
   with the ordinary reader at focus −1. Run logged headless playbacks
   separately for the two initial player focuses and for −1. Treat a
   focus change as a boundary for state comparisons. No two different
   focuses can establish equal published states by assumption.
4. Verify the same controller, typed setup, authority, recorded orders,
   results, score events, statistics and actual per-source reports
   within a pair. Compare the closed logs from beat zero through
   the terminal beat established independently by [native Sync](../T51/README.md).
   Keep later rows and scheduled checks distinct. Require a report
   at each live multiple of 50 for each source in each file, both
   live logs and all independent reads in agreement. Check byte order
   against the stored and computed values before comparing. Report
   the first different beat, key and counts for each stream. Check
   unmodified file hashes after playback.

Preserve setup failures, early stops, absent switches, missing data
and discrepancies. Recount independently and test rejection of a
missing beat, changed non-report value, reordered or duplicated report,
and an elapsed suffix presented as live. These checks cover only the
logged fields. They cannot prove equality of every property sent to a
client. No public service, original peer or stock map is involved.
