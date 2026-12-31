# T508 · Preserve absent aircraft impact handlers

The [T507 pilot](2026-12-31-air-losses.md) on XEA3204 recorded a
tick 9 call to a missing impact handler in its zero-scout observer.
That listener installed a handler where the test unit had none.
Even with equal live streams, do not count the intercepted event
as a normal handler or infer a production failure from its fault.

Keep T507 and the older families byte stable. On the same four
actors and sites, selector 508 uses identical T507 ordinary bytes
and wraps impact only if the lookup returns a function. Perform
the lookup once. Leave every other value and absent handler in
place. Forward all arguments and return values, emitting a marker
only while active. Do not synthesize a missing event. Require
the original marker checks and full reference neutrality. Reject
probe-only faults before counting an observation as verified.

Start with `airGuard` on XEA3204 at counts 0 and 1, ordinary
then observed. Use `air-water-508-ID-N-a` or suffix `-p`.
Replay both recordings of each new pair independently, link the
changed script identities and compare T507 and T508 ordinary
outcomes. Extend the same check to additional actors with a
missing handler when observed. Retain the T507 negative result.
