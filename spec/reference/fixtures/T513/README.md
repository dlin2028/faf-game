# T513 · Relocated Player and Independent installations

The [sim-108 Player profile](../../../changes/2026-12-31-player-exchange.md)
passed the local release checks. Keep this distinct from an ordinary
opponent using FAF 3840 and the live lobby. Both test fields have
independent identities.

## Reproduce

Build the Player installation with [Install-Play.ps1](../../../../Install-Play.ps1).
Independently reconstruct [sim-108](../../../reproduction/sim-108.md)
and use the [desktop builder](../../../reproduction/desktop.mjs)
to install the second provider. Move both installations to separate
new folders. Follow the [T497 procedure](../../../changes/2026-12-31-play-exchange.md)
with the [sim-108 manifest identities](../../../changes/2026-12-31-player-exchange.md).
Verify the 6,370 generated files, 191 common runtime inputs and 14
additional Player files. The Independent manifest has 6,561 entries.
Neither installation may share files through links.

```powershell
node tools/independent-exchange.mjs --edition sim-108 $player $independent $newExchange
node tools/compare-replay.mjs skirmish $recording $player $independent $newRead
node --test tests/play-exchange.test.mjs tests/relocated-orders.test.mjs
```

The first two independent installation attempts ran out of disk space
during copying. They produced no qualified installation. The third
used the same verified reconstruction. The installed manifest matched
its expected digest before and after relocation.

## Arsenic Ford

The two [writers](games.tsv) produced distinct files with equal live
states and checks. All [four playbacks](playback.tsv) matched the 3,664
live states, 74 scheduled and stored checks, end beat 3663 and both
results. Army 2 lost at 3581 and army 1 won at 3633. All four readers
also agreed on the two subsequent states and the complete result
and lane streams. These server runs had no player orders.

## Silence Ridge

On each installation, replay both writers from each of the six
[L39 matches](../L39/pairs.tsv). All [12 recordings](orders.tsv)
matched the earlier T505 reads, including order authority, movement,
self-destruction, end beats and both outcomes. Each reader covered
3,600 live states, 80 checks and 160 stored reports. Twelve reports
arrived after the beat they describe. These recordings came from
local custom and automatic seat tests. The current profile's own
two custom matches are [T512](../T512/README.md).

## Relay Plain

The [fresh desktop skirmish](skirmish.tsv) used seed 10393, one human
seat with no input and one AI. The live writer reported defeat for army
1 at 2405 and victory for army 2 at 2457. The second live attempt
closed normally after the score. The first guard expected the old
recording's earlier results and terminated its client after GameEnded.
Its recording is excluded.

The other Player installation and the Independent reader agreed through
beat 2487 and both later states. Both matched all 50 stored reports
and the live results. The [older sim-32 file](relay.tsv) had the same
winner and ended at 2383. Its sim-108 playback first differed from
the sim-32 state at 62 and from the stored checks at 100. Each new
reader matched only two of 48 reports and verified no end or outcomes.

The last four columns of the fresh receipt compare the first unequal
state and check against two runs of that old file. The sim-32 reader
differs at 62 and 100. The sim-108 reader of the old file matches the
fresh sim-108 playback through beat 2387. The first state difference
is 2388. Beat 2400 has no counterpart among the older file's checks.
Keep the original installation with each recording.

The second Player desktop then played the same 23,660-byte file
with `-TestTicks 2487`. The replay helper produced 614,883 bytes
of keyframes and cleared them on exit. The helper and desktop both
exited with status zero. The recording digest and all 6,575 installed
entries matched before and after playback. This desktop check has
an explicit cutoff. The two unbounded readers establish the end beat.
