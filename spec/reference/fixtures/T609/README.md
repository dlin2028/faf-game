# T609 · Construction bot and pod lifetimes

Generate `mobileHelpers` with the [paired runner](../../../../tools/differential/README.md).
Keep group seven of [T605](../T605/README.md) unchanged except for the
[specified observations](../../../changes/2026-12-31-mobile-helpers.md).
Use the [two private recording identities](reference.tsv) and
[sim-119](../../../reproduction/sim-119.md). Check with
`node --test tests/mobile-helpers.test.mjs tests/helper-roles-119.test.mjs`.

Across the two [installed trials](installed.tsv) all 722 states,
16 checks, 722 views, 24,018 entries and 24,380 markers match. Both
arms retain the original T605 markers and agree on live behavior.
Neither passes strictly. The post-limit differences cover 18 views
and 522 entries.

The [four new roles](roles.tsv) follow three Cybran bots and a
UEF pod anchor. Compare [owner and focus intervals](links.tsv)
at script ticks with [native lifetimes](native.tsv) at completed
beats. The first and third bots each have 40 witnessed rows and
the second has 52, including the move into array entry one.
Count the ZXA0003 anchor only while its physical parent is the
unique matched pod. It has 352 observations in each arm.

The [pose observations](poses.tsv) and [selected points](points.tsv)
include flight and return. A helper with shared focus does not
establish an independent work contribution. No comparison here
credits unrelated engineering, weapon or damage behavior.
Preserve the original T605 counts when comparing editions.
