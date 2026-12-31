# T490 · Shared helper slot 1

In the stationary [T489 pilot](2026-12-30-mobile-factories.md),
UAS0303 and UEL0401 first disagree with sim-105 on helper slot 1
at tick 5. Each has 244 unequal point readings. The ordinary work,
outcome and live simulation already agree. Isolate the local child
before changing an installed model.

## Required transform

The [roster](../v2/attachments/roster.tsv) resolves twelve actors to
the same two-slot UEA0001 model. Check all three [control keys](../v2/attachments/controls.tsv)
before applying a common bind. The scale words are `3fcccccd` on
the seven external helpers and ZXA0002, `3dcccccd` on UEA0001,
UEA0003 and ZXA0001, and `3df5c28f` on ZXA0003.

* Keep slot 0 unparented, translated by zero, with local WXYZ
  `3f7fffff 33b504f3 00000000 00000000`. Keep its existing bind.
* Parent 1 to 0 with positive-zero XYZ and identity WXYZ. The
  generated offset inherited from the visual design must no longer
  move the measured slot. Preserve the authored surface and recalculate
  the bind relative to the existing root.
* Retain the measured miss on `AttachPoint`. The reference spelling
  `Attachpoint` differs in case. These trials use a numeric lookup.
  Keep the generated name unless an active name lookup requires it.
  No direct playback group is registered for these actors.

Replay the two pilots with only that bind changed. Check the result
on both schedules for the other five parents. Separate socket, entity,
product, progress, marker, state, check, event and tail differences.
Do not equate the extended −1 attachment with numeric slot 0. A
diagnostic point establishes pose behavior only. Keep conditional damage
and timing effects uncredited until their own operations are observed.
