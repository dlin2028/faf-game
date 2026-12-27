# L36. Both custom rooms finished after the wait changed

Two local scfa-re installations of sim-34 each hosted once on
Silence Ridge. The [custom diagnostic](method.md) used mode zero,
a private loopback controller and scripted desktop input. No service,
stock field or ordinary FAF peer participated.

## Readiness and launch

In all three [attempts](rooms.tsv), both engines logged a connection,
peer features `0x1b20` and build `3478e16`. Each host removed an
unrecognized peer and reported a disconnect before adding the peer
and accepting the join. Neither controller connection received
`EstablishedPeer`.

* **a010** waited for that name in the first input step. Both sides
  reported `GameFull`, but neither advanced to readiness. Both required
  a forced stop after the deadline. There was no recording.
* **a011 and a012** waited for `GameFull`. Both logs independently
  showed the peer connection before the ready clicks. The controller
  received one guest Ready update and two army assignments before
  launch. In each game both writers stored true for both Ready
  fields. The evidence cannot isolate what a click changed.

The controller sent five frames per attempt. The host reported 35 game options,
including two slots and an integer observer flag. All four recordings
of the completed games omit the slot count and store a boolean
observer flag. The
[custom settings](../L39/method.md#inputs-and-authority) differ from
the automatic setup.

## Orders and results

In the four ordinary reads at focus −1, the move appeared in updates
one beat after its [recorded position](../L39/pairs.tsv).
The second commander had a
delayed self-destruct request. Both live applications reported army
two defeated at 229 and army one victorious at 281. Both sockets
received matching statistics and game end before closure. The two
sources echoed statistics and end after 314 Advances and changed
focus after 315 and 316.

Each [opposite reader](../L34/reads.tsv) ended at 311. Within a pair
all state rows, update counts, Sync bytes, scheduled checks and
ordered registrations matched. All four readers exited zero with
no mismatch, desync or crash. The [delivery positions](../L39/findings.md)
include six late source deliveries across the games, stored in 12
copies. The four writers store 56 reports for 28 distinct source
deliveries. Every stored value matched
the computed check. Full live traces are absent.

Opposite desktop playbacks repeated the 11 moderator events and
reported score receipt before exit. None sent independent results.
The reader statistics differed from the controller in seven numeric
values out of 150 per comparison. The cause is unknown.

## Failed checks and warnings

The first reader finished. The next inventory check rejected an
active desktop replay keyframe before a second read began. A later
round covered all four recordings and reproduced the first read.

Every custom client failed a separate 713-beat speed probe. It tried
a 3841 recording with 3840 data and could not load `SCMP_028`.
The completed games used 3840 and fixes `0x1F`. Each live desktop
logged ten warnings in a completed game and seven on a010.
Each playback and reader logged seven. Desktop logs include a
preference traceback. Reader initialization called a missing
`GetPreference`. In the two completed games, live socket interruptions
followed the exit requests.

The launcher reported two checks of 6,500 files per installation
per attempt. The review used those receipts. Endpoint sampling of
the primary process cannot establish isolation. Desktop replays also
reported a hidden timeline helper.
