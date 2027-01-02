# T746 · Both commanders move on Syrtis Plateau

The [sim-132 Player](../T744/README.md) hosted and joined an
original-data setup on the same PC. Both sides used the pinned
x64 scfa-re desktop. Both commanders moved toward separate ground
targets in each game. The Player deliberately self-destructed.
Both desktops reported its defeat and the opponent's victory.
All eight [opposite desktop playbacks](opposite.tsv) reached score.

| Trial | Player | Live logs | Original move → first motion | Player move → first motion | Finish order |
| --- | --- | --- | ---: | ---: | ---: |
| m01 | Host | Yes | 117 → 121 | 136 → 140 | 277 |
| m02 | Guest | Yes | 118 → 122 | 136 → 140 | 277 |
| m51 | Host | No | 117 → 121 | 136 → 140 | 277 |
| m52 | Guest | No | 117 → 121 | 137 → 141 | 278 |

The [moves](moves.tsv) use prior advance counts. The first
changed horizontal position is a script tick from diagnostic
playback. The closest observed distance was below one world unit
for both commanders. Neither landed exactly on its ordered point.
The [results](trials.tsv) use completed beats. Each game had a
distinct seed, defeat at 353, victory at 405, end at 435 and
439 recorded advances. Repeated games check behavior with new
inputs. Within each game both writers recorded identical command
bytes.

## What the desktops saw

Each logged game produced 436 [files through end](beats.tsv)
on each live desktop and each reciprocal playback. The four streams
were byte identical within each game. Every scheduled checksum
matched both sources' [native reports](checks.tsv). The two moves
preceded their respective headers by appearing after 117 and 136
advances in m01 and 118 and 136 in m02. The headers were one beat
later. Beat zero had no tick marker. The live host and guest also
agreed through shutdown. The first difference from each opposite
playback was at 440, after end. Tail missing counts refer to the
longest stream in that game. No live log coverage is claimed for
the two unlogged games.

The initial m52 original-data playback stopped after the guard could
no longer verify a child process. It had previously recognized a
keyframe helper. The desktop failed to close in nine seconds and
was stopped. No endpoint violation was reported. The failed check
did not identify which child condition failed. We kept the attempt
separate and repeated the same recording with a fresh profile, the
same checks and extra diagnostics for a repeated failure. The
repeat exited normally. The eight passing playbacks exclude the
interruption.

The [launch review](reference-setup.tsv) found the same peer feature
mask and five recorded simulation fixes on both live desktops.
The [warning groups](reference-warnings.tsv) include an option type
trace on desktops and a preference function trace on readers.
The two unlogged hosts each had an extra listener-106 warning.
An earlier counter looked for “receiver” and missed that wording.
The recount uses the listener message. No reported desync or
observable change to the result accompanied it.

## Reproduce

1. Follow the [two-seat procedure](../../../changes/2027-01-01-two-issuing-seats.md),
   [T530 controller](../T530/procedure.md) and [T688 motion check](../T688/README.md).
   Verify [inputs](inputs.tsv), including all seven map files, and
   the [mount order](reference-mounts.tsv). Each desktop uses a
   separate home and controller on loopback. The original-data side
   resolves the generated field from the private map root. The Player
   resolves it from its installation. Use North, UEF, start one,
   owner 101 as host and South, Cybran, start two, owner 202 as guest.
2. Use [the earlier move](peer.steps) on the original-data side
   and [the later move and finish](move.steps) on Player. Keep
   [both native recordings](recordings.tsv) unchanged. With each
   seat taking the Player role, use the [L37 log settings](../L37/method.md)
   for one pair and its opposite playbacks, then repeat without logs.
   The live setup records 0x1F explicitly. T688 selected the same
   mask by game version. The older peer validator rejected the new
   option at offset 187. Use the dedicated launch profile below.
3. Read each file on both headless profiles and repeat with the
   [T688 observer](../T688/observe.lua). Compare every [reader output](readers.tsv)
   and both commanders at each script tick. The [motion table](motion.tsv)
   stores inclusive runs of XYZ then WXYZ as binary32 words.
   Adjacent identical samples share a row. A dash denotes absence.
   The 16 instrumented reads matched all 13,920 observations and
   reproduced the clean streams. The 16 clean reads covered 6,976
   live states and 144 scheduled checks. All have two later states.
4. Use the independently established terminal beat and correct
   Player role. The first command takes the four private log leaf
   directories in live host, live guest, host reading guest, guest
   reading host order. Use a new output for each writer. The
   [installed comparison](installed.tsv) matched all five output
   streams on both relocated installations.

```powershell
node tools/peer-beats.mjs $HostTape $GuestTape 435 host $LiveH $LiveG $ReadH $ReadG
node tools/compare-replay.mjs syrtis-launch 435 host two-seat $Tape $Player $Moved $Output
node --test tests/peer-control.test.mjs tests/peer-beats.test.mjs tests/neroxis-two-seats.test.mjs
```

These matches used a local controller, two x64 desktops and explicit
map inputs. They leave x86 order issuance, ordinary service admission,
automatic map acquisition and [S3 and S5](../../../GOAL.md) open.
