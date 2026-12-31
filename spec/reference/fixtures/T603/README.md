# T603 · Comparing Neroxis recordings

[Scope and validation](../../../changes/2026-12-31-neroxis-recordings.md)
cover the seven pinned generated fields. The measured cases here are the
two [T533](../T533/README.md) controlled loopback tapes and the T602
16-player local AI writer on sim-118. The command below takes a native
recording, the Player folder, the relocated Independent folder and a
fresh output directory. Use a separate directory for each tape.

```powershell
node tools/compare-replay.mjs syrtis-peer $HostTape $Player $Independent $Run1
node tools/compare-replay.mjs syrtis-peer $GuestTape $Player $Independent $Run2
node tools/compare-replay.mjs local $SixteenTape $Player $Independent $Run3
node --test tests/neroxis-recordings.test.mjs tests/neroxis-playback.test.mjs tests/replay-reader.test.mjs
```

The [receipts](playback.json) identify both readers and all seven loaded
map inputs per field. SHA-256 covers the raw file, its header and command
bytes separately. Each receipt digest covers the private comparison JSON
from that run. The ordered report digest covers UTF-8 JSON.stringify of
the reports.rows array. Keep native checks separate from reports stored by
the writer. Terminal beats are inclusive. The two following states are
compared separately. Each sync frame adds eight bytes of framing.

* Host and Guest have different typed headers. Both readers reproduce
  the same 268 live states, six computed checks and 12 source reports
  per tape. States, checks, lanes, sync payload with framing and registry
  digests equal all four earlier T533 playback traces, including those
  using the original provider. In each run army 1 loses at 185, army 2
  wins at 237 and the game ends at 267. The version selected the playback
  fixes. This does not establish a negotiated live feature mask.
* On the sixteen-player tape each reader reaches beat 17,719 with
  355 computed checks and 355 matching reports, including 351 reported
  after the associated advances. Both observe 16 timed results and
  identical warning counts. Preserve the 156 discarded-object,
  location and other fault records and the separate AI warning. The game
  has 18 native army records including the two nonplayers.

All three comparisons agree on the full fields, events, results, streams
and shutdown states. These are local reads. No login or service discovery
took place. An ordinary peer reaching the generated field through the
public service remains unverified.
