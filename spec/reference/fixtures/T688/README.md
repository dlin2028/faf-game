# T688 · Local orders on Syrtis Plateau

Both [directions](trials.tsv) completed through the local controller.
The 64-bit Player issued a ground move in each seat. The original
32-bit peer recorded the Player's orders and issued no move of its
own. **No pair passes the two-seat order requirement.**

| Run | Player | Move | First changed XZ | Nearest sampled XZ | Finish | Defeat | Victory | End |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| m02 | Host, UEF | 137 | 141 | 183 | 277 | 353 | 405 | 435 |
| m05 | Guest, Cybran | 132 | 136 | 189 | 273 | 349 | 401 | 431 |

Move and finish are prior advance counts. The next two movement
observations use script ticks. Defeat, victory and end are completed
simulation beats. The Player deliberately lost by commander
self-destruction. The nearest approach stayed short of the exact
issued destination in both recordings.

## Reproduce

1. Use the [local controls](../../../changes/2027-01-01-local-orders.md)
   and [T530 procedure](../T530/procedure.md) with the pinned
   [sim-129](../../../reproduction/sim-129.md) Player and
   [input list](inputs.tsv). Verify 6,666 declared files and the
   manifest. T533 and T688 differ only in the manifest row of this
   list. Check the seven Syrtis files from the generated Player field
   against the independent local map vault. Keep fresh separate
   profiles, the stock 32-bit executable and data, explicit mounts,
   loopback controller and disabled launcher. Neither seat signs in.
   The peer binds UDP on all interfaces. The controller addresses
   both seats locally.
2. Use North as host and South as guest. Swap which side runs the
   Player. Use the [selection, movement and finish sequence](move.steps)
   on that side with a 650-beat watchdog. Record both native files.
   Check both identities before and after playback. Keep this
   [one-seat result](recordings.tsv) separate from an ordinary
   service match. A real lobby, an eligible peer and a permitted
   service path to revision 3840 remain unverified.
3. Run the following checks on retained native files. Replace the
   file names with each pair in host, guest order. Use the terminal
   beat from the reader. Check the issuing role and declared scope
   explicitly. The last command must reject this pair.

```powershell
node tools/neroxis-orders.mjs Host.scfareplay Guest.scfareplay 435 host one-seat
node tools/neroxis-orders.mjs Host.scfareplay Guest.scfareplay 431 guest one-seat
node tools/neroxis-orders.mjs Host.scfareplay Guest.scfareplay 431 guest two-seat
node --test tests/neroxis-orders.test.mjs tests/peer-control.test.mjs tests/native-control.test.mjs
```

The original self-destruct-only control still rejects ground moves.
The new check compares decoded headers, player authority, native
command bytes and the [two report positions](checks.tsv) for each
beat. Playback approval remains separate. Every pair carried a
complete sequence at beats 0 through 400 in steps of 50.

Check both playback directions as an unordered list with multiplicity.
For M02 and M05 each desktop must play the other seat’s recording
exactly once. M01, M03 and M04 have no such playbacks. For each of
the five attempts, require both writers on each headless profile
(`original` and `player`). Reject a duplicated direction, a missing
combination or an unknown profile even when the file hashes and
score checks pass.

## What was observed

All five trials completed. Both peers recorded identical command
bytes within each pair. Each pair has two distinct native files.
[Twenty headless reads](readers.tsv) across both profiles and both
writers agree on 8,704 live states, 180 checks, terminal beats,
outcomes, lane sizes, Lua Sync and registry. Each reader also
emitted two states after the end. Preserve seven warnings and one
trace per read. No error or desync was reported.

Only m02 and m05 have [opposite desktop playback](opposite.tsv).
Both desktop applications played each other's original recording,
reached score, observed the two army results and the two end
notifications, and closed without forced termination. The 64-bit
desktop reported seven warnings and a trace. The peer reported
seven warnings live and six on playback, without a trace. These
observations do not expose per-beat desktop states.

Attempt m01 found two large peer windows and sent no input.
Attempt m02 addressed the game frame excluding its dialog, with
physical coordinates at 2560 × 1920. The peer's logical area was
1024 × 768. Attempt m03 used the logical child view. Attempt m04
used the commander and Move shortcuts there and m05 tried the
frame with the roles reversed. All input attempts were confined to
the test process. No peer Move appeared in either writer's stream.
The reason remains unresolved.

## Position evidence

Use a fresh diagnostic mount only on a second headless read. Append
LF then [observe.lua](observe.lua) to the independent 263-byte
Neroxis script. Require the combined SHA-256
`7ee96e115b5d282dae155e0a6df5074dc8eb4c3729ff4b2fcb796b33f4ef5e52`.
Prepend only that virtual script at the original field path. Confirm
the physical script, terrain and save reads. Reuse the reader,
recording, options and other mounts unchanged.

The four diagnostic reads per game matched the respective clean
states including both late rows, all reports, Sync, lanes, registry,
warning and trace lines and terminal beat. The ordered position
traces matched across both readers and writers. The [motion table](motion.tsv)
stores identical adjacent observations as inclusive intervals, one
per entity. Columns hold XYZ then WXYZ binary32 words, with a dash
for absence. The 6,936 measured rows include script ticks 1 through
435 on m02 and 1 through 432 on m05. Keep the final script tick
separate from the end beat. These measurements establish travel
during diagnostic playback only. The observer was absent during
live play and ordinary exchange.
