# L41. Can the installed client close normally after the score arrives?

Both [L40](../L40/method.md) live games on Relay Plain sent the last
result and received score data. Both remained open after a window
close request. Both guards had to terminate the child. Those attempts
failed shutdown. Keep them and their recordings unchanged.

## A testable difference in the client

At the pinned revision the [frame close handler](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/app/WSupComFrame.cpp#L206-L223)
requests the escape dialog in an ordinary window. A minimized frame
takes the main-loop exit path. The [platform event](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/platform/sdl/WindowSdl.cpp#L363-L372)
and the [shell dispatch](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/platform/shell/Shell.cpp#L893-L906)
connect a minimized window to this condition. These code paths predict
different responses to the same close request. They do not identify
the window that received either earlier request.

Use the same two installed builds as L40. Retain the exact L40 live
command, seed, cap 18,000, empty input, profiles, version pins, separate
run folders and full installation checks. Use fresh working directories.
Keep the complete L35 desktop guard and L40 deadlines. Start sim-32
first. Start sim-34 after a clean sim-32 shutdown and recheck. No
changes to the client, launcher, options, speed, game, network or user
settings. Never send keys, click a control, activate a window, change
focus deliberately or close another application.

## After the last result

1. Record defeat, victory, `GameEnded` and score receipt from the
   actual live log. Require the two L40 outcomes at 2301 and 2353.
   Wait at least 90 seconds after the final event. Verify the game
   remains at the result. Keep a timer exit or a spontaneous exit as
   a distinct observation. Neither tests the proposed close.
2. Refresh the live process. Require its captured executable, process
   identity, direct launcher parent and a nonzero main window handle
   owned by that child. Refuse a reused or replaced window, an active
   second desktop or an unverified owner. Check whether the window
   is already minimized. If so, record that and leave its state alone.
   Otherwise post one [asynchronous](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-showwindowasync)
   [nonactivating minimize](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-showwindow)
   request (`SW_SHOWMINNOACTIVE`, 7) to that window only.
3. Recheck ownership and [minimized state](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-isiconic)
   until stable for at least one second, for at most ten seconds.
   Recheck process, handle and state immediately before making the
   same normal `CloseMainWindow` request as L40. Keep the request
   return value. Require the child and launcher each to return zero
   within their existing ten-second grace periods. Retain ordinary
   stop handling for failures. A forced stop, unverified request,
   unexpected connection or failed restoration fails the trial.

Retain all timings, handle and ownership observations, guard samples,
engine diagnostics, before and after file identities, result and
recording privately. If an engine helper appears without a replay,
stop. Preserve every failed attempt. A request accepted by Windows
cannot establish an application exit. A process exit cannot establish
a complete recording.

## Predictions and playback

Predict the owned window begins unminimized, becomes stably minimized
and closes normally on each build. Predict the recorded result and
first native reader end 2383 persist. Reopen each valid file under
the L40 process, authority, recording, native reader, provider and
opposite desktop tests. Check byte identity against each other and
against the L40 live recording with SHA-256
`18a12b2b4cf8efb8453738cfd3eec5731343d0299f834a3d7d9f96ebb5de10e1`
separately. Distinguish playback input from writer output. Only a
writer creates a new build receipt and native recording in its run
folder. In playback check the input against the original receipt
and require no second recording. Retain every extra advance or
report and every difference in statistical detail.

Have a separate reviewer reject reused identity, premature minimize,
missing stable samples, close before score, timer in place of the
requested close, a forced exit relabeled clean, a switched writer,
a different report and missing end evidence. Classify observation,
process status, simulation result, playback and cleanup independently.
This bounded test covers local applications on one machine. It does
not measure a menu click, ordinary user behavior or the FAF service.
