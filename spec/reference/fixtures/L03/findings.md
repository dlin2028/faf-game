# Vanilla lobby results

**No mixed vanilla match reached player admission.** The [trials](results.tsv)
use the executable identified in [L03](README.md) without any extra input,
map or initialization file on that side. These are local endpoint tests.
The vanilla program bound to all IPv4 interfaces. Both test peers targeted
only loopback. The stock executable attempted Steam statistics at startup
even with the no-Steam option. Socket observations do not establish
complete network isolation.

## Trial keys

* `vanilla` is the supplied installation using its own default data path.
* `stock-control` uses the x64 engine with the base archives. It failed
  during user interface startup before a game endpoint could be observed.
* `faf-control` uses the unmodified x64 engine, the pinned 3840 packages
  and private control data on SCMP_012, as in L02. This comparison holds
  the scenario name constant and changes the engine and game data.
* `sim-4` uses the x64 engine with the standalone provider and manifest
  `b49946707af59a10eb4a7adaec2817263856fea8a58861e95ead1c08fed1bb1c`.
  This provider has its own map names. A background simulation probe
  requested SCMP_028 and failed to find it. The same probe warning occurs
  in working local pairs in [L04](../L04/README.md).
* `observer` is a private host that measured the expected test join.
  Its SHA-256 is `44200d92829df953192a3df0b84d598420f4b28e8dfc661a4de5be88dd149ea8`.
  `join-test` is the unexecuted experimental client in
  [the negotiation plan](negotiation.md).

## Evidence

The first adapter helper expected the other executable name. Discard
that attempt. In the next two runs no Idle arrived before the 47-second
deadline. The helpers closed the windows normally. The tests establish
no successful adapter handshake with this executable.

Via [the LAN route](lan.md), both host roles observed a connection and
a pending player. A vanilla guest sent type 130 and a vanilla host
reported no receiver for type 100. The x64 hosts logged the same first
problem whether they selected a stock scenario or an independent one.
One observed ten-byte Join body matched the x64 public fields for the
synthetic test player and an unassigned ID. No other message mapping
is established. A test ending in −1 needed a forced close. Repeating
the same boundary with ordinary closes and both host roles prevents
mistaking that timeout for the initial cause.

Windows Application Control blocked the separate Join experiment before
client startup. The test build had SHA-256
`410fdb9ac83f10e1feead8df89b5609a1e19a538d71ead12b5903e62d37ee615`.
The system recorded events 3077 and 3033. The vanilla host subsequently
closed normally. No security or installation setting was changed. There
is no evidence that translating this one type would complete admission.
Version, session setup, content checks, play and both recordings remain
unverified even if the first message can be understood.

This failure precedes the question of stock map agreement. Distribution
of original data is not a prerequisite for this test. No original maps
are included in the standalone build.
