# T459 · Local installation and native Relay Plain playback

[Install the current local profile](../../../../docs/play-profile.md).
The two relocated local builds were [sim-99](../../../reproduction/sim-99.md)
and [sim-100](../../../reproduction/sim-100.md). Both passed the local
launcher's verification under Windows PowerShell and PowerShell 7.
The [installer contract](../../../changes/2026-12-30-play-profile.md)
and [trial plan](../../../changes/2026-12-30-relocated-trial.md) distinguish
a verified desktop launch plan from a native headless game.
No interactive desktop match or service connection was attempted.

## Repeat the native exchange

Use the [pinned tools](../../../reproduction/pins.json) in
`.tools-build/src`. Set a fresh output path for each operation.
Build the packages once. Move each complete package to the recorded
destination before taking any measurements. Keep the trial folders
in place while replaying.

```powershell
.\build.ps1 -Edition sim-99 -LocalLauncher -Output 'out\Writer'
.\Install-Play.ps1 -Output 'out\Reader'
Move-Item -LiteralPath 'out\Writer' -Destination 'out\Flight 99'
Move-Item -LiteralPath 'out\Reader' -Destination 'out\Flight 100'
& '.\out\Flight 99\Play.ps1' -Check
& '.\out\Flight 100\Play.ps1' -Check
node tools/trial.mjs --edition sim-99 'out/Flight 99' out/game99 --local-launcher --outcomes --timeout-seconds 1800
node tools/trial.mjs --edition sim-100 'out/Flight 100' out/game100 --local-launcher --outcomes --timeout-seconds 1800
node tools/transfer.mjs --relay 'out/Flight 99' out/game99/001 'out/Flight 100' out/from99
node tools/transfer.mjs --relay 'out/Flight 100' out/game100/001 'out/Flight 99' out/from100
```

[Each default run](relay.tsv) matched 6,428 states and all 129
scheduled checks and reports. Army 2 lost at beat 6,345. Army 1
won at 6,397. The game ended at 6,427. Each recording had 6,440
advances and no human commands. Both opposite readers also matched
the source reader through shutdown, including the 6,430 state
records, check streams, sync bytes and lane sizes. Each default
server and its reader logged 63 AI faults, 36 discarded-object
warnings, one preferences warning and seven other warnings.

The separate sim-100 `--lead-ms 0` trial recorded 6,427 advances for
6,428 live states. The states, checks, reports and outcomes match.
The strict interval check rejected this file. It was never admitted
as a source for the exchange.

## Other recordings and exclusions

The [L41](../L41/readers.tsv) writer paths identified one historical
recording. Both relocated readers agreed with one another and
[disagreed with the recording](historical.tsv) on 46 of 48 checks
starting at beat 100. Both reported a malformed mismatch warning,
no verified end and no final results. Keep this failed comparison
separate from the new default AI trials.

The historical [L02 installed-peer files](../T456/T456.md) could
not be located. They had a different setup. No service match or
ordinary unmodified FAF client participated in these local trials.
The current exchange establishes neither S3 nor S5.
