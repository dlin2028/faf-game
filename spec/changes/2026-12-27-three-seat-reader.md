# Read three-player native recordings

The two-player [native reader](../reference/fixtures/L34/method.md)
rejects all nine recordings from the three private
[L44](../reference/fixtures/L44/method.md) rooms on sim-34. It reports
the third source and eight callbacks from that source in each file.
Keep that reader's result with the original trials. Use the following
contract for subsequent inspection and comparison.

* For `native-peer` accept two or three armies with exactly as many
  sources. Require one human per army, the same index and name on its
  sole source, distinct positive decimal owner IDs, matching timeouts,
  the five ordered fixes, raw framing and final Advance as before.
  Apply all existing command and termination checks to the third source.
* Source 2 may send `ToggleSelfDestruct` with exactly `owner = 3`
  and `noDelay = false` for the single entity 2097152. It may send
  `ModeratorEvent` with exactly `From = 3` and a nonempty string
  `Message` with no entities. Treat the text as data. These are
  observed shapes, not a required sequence or evidence of an outcome.
* Keep the source limits of all other profiles and the two-seat
  [Silence Ridge control](../reference/fixtures/L36/method.md).
  Retain the previous rules for sources 0 and 1. Diagnostic output
  cannot authorize playback.
* For the [cross-build comparison](../../docs/reader.md#compare-one-recording-across-builds)
  admit three sources only for a native three-army recording. Preserve
  the installed map check, complete source coverage and all end checks.
  Test wrong owner, entity, source, name, count, callback fields and
  producer. Reread all nine files and test a new sim-36 room. Compare
  a trusted recording across the two installations. Report any missed
  checks, missing results or differing states. This exercise uses local
  players and independently authored fields only.
