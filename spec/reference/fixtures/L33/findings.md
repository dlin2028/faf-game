# L33. Local negotiation reached both automatic games

Two scfa-re installations took turns hosting on the authored Silence
Ridge field. Both games reached `GameEnded` on both controller
connections. The [local negotiation test](method.md#local-negotiation-control)
used a private controller on loopback. It gives no evidence of
authentication, service selection or a match with an ordinary FAF peer.

## Four starts

The [attempts](attempts.tsv) distinguish the requested profile from
the observed `CreateLobby` mode. A dash means there was no such event.

* **a001** stopped during graphics startup before controller acceptance.
  The host required a forced stop and exited with status -1. A profile
  warning and a failed file move preceded the stop. The cause is unknown.
* **a002** reached one custom host lobby. It reported 35 game options,
  eight player options and two slot clears. A background path error
  and a socket interruption appeared in the log. The host exited zero.
  There was no guest or game.
* **a003 and a004** exchanged installations while the host kept seat one.
  Both peers reported build `3478e16`, features `0x1b20` and game data
  3840 with fixes `0x1F`. Both controller connections reported
  `EstablishedPeer` before either launch. Both ends preceded closure.
  All four processes exited zero.

For a002 through a004 the controller received Idle, sent the observed
mode and received Lobby. The sampled TCP and UDP endpoints matched
the assignments. These samples cannot establish isolation. The live
runs do not test all [plan boundaries](../../../../tests/native-launcher.ps1).

See the [opposite playbacks](../L34/findings.md) and the later
[two-seat custom trials](../L36/findings.md). The
[service requirements](../../../GOAL.md#acceptance-criteria) remain open.
