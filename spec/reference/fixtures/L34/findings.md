# L34. Both automatic games reproduced on the opposite installation

For each [automatic game](../L33/findings.md), both live sockets
reported army two defeated and army one victorious. Both opposite
headless readers reproduced those results. Native Sync placed game
end at beat 275 in a003 and 271 in a004. Neither game has a complete
live state trace. These were local scfa-re peers on Silence Ridge.

## Which evidence establishes each result

The [comparison](method.md) separates three observations.

* The live sockets each received both results, identical statistics
  within the game and an end event. Both desktop logs recorded direct
  sends. Each recording contains the two sources' later echoes.
* Each opposite desktop replay reported score receipt before exit.
  It repeated all 11 moderator events and sent no direct terminal
  messages. Those callbacks establish neither a fresh desktop result
  nor a visible score screen.
* The opposite readers used focus -1 and period 50. Within each pair,
  the published states, update counts, native Sync bytes, scheduled
  checks and 5,334 ordered registrations matched. The readers reported
  zero mismatches, desyncs or crashes. The recorded checks matched
  the computed ones, including beat zero.

The controller statistics match across peers. Against the reader's
`StatsToSend`, 143 values matched and seven numbers differed in each
game. The cause is unknown. The normalized installation-relative
paths matched within each automatic pair. The a003 access totals
differ by one. These paths cannot verify the full installation.

All four live desktops and four opposite playbacks exited zero.
Each logged seven warnings, including a preference type error with
a traceback. Each live socket interruption followed the exit request.
Each reader also logged seven warnings, including an unavailable
`GetPreference` during session initialization.

## Reading the six pairs

[Reader results](reads.tsv) include the later [custom](../L36/findings.md)
and [logged](../L37/findings.md) games under the same column definitions.
Each row describes two writers and their ordinary opposite reads at
focus -1. Access counts use writer order. The desktop column identifies
the corresponding opposite playback pair.

Defeat, victory and end are Sync beats. Rows count states per reader,
including zero and two shutdown rows. Each Sync record adds an
eight-byte beat and length header to its payload. The file and
payload columns include both shutdown records.

Echo positions count earlier
Advances in each recording. The final echo position covers both
statistics and end. All recordings continue after game end and close
on an Advance. See [L39](../L39/findings.md) for file identities,
orders, source deliveries and the limits of passive inspection.
The mixed profile still rejects these recordings.
