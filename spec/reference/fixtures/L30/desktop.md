# Check the x64 desktop before the first mixed game

Use both installed-peer recordings from [L27](../L27/cases.json),
one with the installed peer as guest and the other as host. Check
their SHA-256 before and after each playback. Require the previous
[L29 headless comparison](../L29/README.md) and the same additional
map input. In a new private profile use the proposed [L30 x64
mounts](README.md), session guards and desktop, with no other client
or controller connected. Keep the L27 playback options, 1280 by
800 window, disabled telemetry and sound, ordinary checks, hidden
launch and normal test-input exit after score receipt. Hold the
UI open for three seconds after the first score receipt and check
the completion marker before accepting. Use the L27 watchdog
and monitor available memory. Keep logs and preferences private.

Verify application and game revision, replay attribution, fixes,
actual mounts, both players' results and end commands, score,
exit status, warnings and any failure. Compare each to the
corresponding L27 x64 playback. A resolved result does not clear a
rendering or script fault. Investigate missing inputs before live
play. This tests desktop playback with the reference map only. The
recordings are the earlier games with original data on both seats.
