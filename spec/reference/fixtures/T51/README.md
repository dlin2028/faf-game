# T51 · Verify the outcome each army receives in playback

Use the pinned headless reader to observe the original standalone AI game's result directly. Preserve the original recording, custody checks, launch identities, live and replay comparisons, strict verdict and any separate boundary finding. This observation only compares the outcomes and frame coverage. It cannot establish a strict pass.

## Inputs

Use a fresh unfocused reader with the ordinary settings and two additional output paths in its private directory. Preserve the existing process and disk checks, including the actual load line, expected army count, focus −1, end beat and verdict. Check file identities separately.

```text
--sync-dump <sync.bin> --lane-sizes <lanes.csv>
```

Use this module from the project root with paths to the two closed outputs and the parsed, independently checked server result.

```js
import { verifyReplayOutcomes } from './tools/replay/outcomes.mjs'
const evidence = await verifyReplayOutcomes(syncPath, lanesPath, liveResult)
```

Require a natural terminal result with empty error and stop reason, E equal to lastBeat, beats equal to E + 1, and a complete list of distinct positive one-based army indices and exact result strings. Compare by army, independent of player order. The normal live validator remains responsible for the roster, names, teams, winner, production and limit.

## Coverage and decoding

1. Require the exact pinned lane CSV header and a complete row per reader beat from zero through E + 2 inclusive. Check decimal fields, column count, zero desyncs and row order. Accept LF or CRLF. Require a final line ending. Check the two shutdown rows separately from the live result.
2. For each positive `lua_sync_bytes` expect one little-endian unsigned 32-bit beat and one unsigned 32-bit byte count in the dump, then exactly that many bytes. Both fields must agree with the CSV. A null stream has zero bytes and no frame. Read to physical EOF and reject missing, misplaced, repeated, extra or torn frames, including errors after E.
3. Decode one whole SCR value per frame with the project's bounded reader. Accept a nil Sync or a table. Ignore unrelated keys only after decoding. Reject unsupported types, ambiguous keys, malformed strings and trailing bytes. Limit each payload to 16 MiB and a lane row to 1 KiB. Stream the input files so memory does not grow with match length. These are local evidence limits.
4. Record the first top-level GameEnded value other than nil or boolean false. Lua considers numeric zero true. Require that first event at E. A mention in a nested table or string gives no evidence.
5. Process top-level GameResult entries across the entire live interval. Each entry must identify an expected army at numeric key 1 and its result at numeric key 2. Reject ambiguous duplicate updates for an army in one packet. A later packet can supersede an earlier result. Require each army's last outcome through E to equal the server's exact string. A shutdown packet cannot supply a missing result. Reject a conflicting shutdown result.

Return `{lastBeat,readerBeats,frames,syncBytes,players}` with the observed first end beat, lane row count, number of dump frames, total payload bytes and ascending `{army,result,beat}` entries. The beat is the last result update for that army through E. Fail on missing or uncertain evidence.

## Source review and tests

The pinned public source under `scfa-re/src` defines the flags in `headless/HeadlessMain.cpp` 445, 474, the CSV layout in `headless/ReplayRunner.cpp` 341–397, the dump in `RunReplay` 1339–1377 and the end predicate in `InspectSync` 307–338, 1413–1417. Dump file errors may omit bytes. Cross-check every positive length. `moho/sim/SimTick.cpp` 853–876 serializes Sync as a tagged value. `server/ServerMain.cpp` in `ReadGameResults` 1377–1397 and `Run` 4136–4140, 4172–4180 applies outcomes by army until the server stops. These are source expectations pending native observations.

Test an early defeat, revised result, out-of-order seats, false and numeric-zero markers, nil and missing streams, and both tail rows. Reject gaps, false or misplaced markers, stale outcomes, malformed SCR and inconsistent binary or CSV framing. Use synthetic data only in public tests.
