# T484 · Longer upgrades and headquarters prerequisites

Exercise every upgrade marked untested in the [T477 roster](../reference/fixtures/T477/operations.tsv).
The intervening coastal and yard trials issued no upgrades. Require 675
distinct roster IDs, 32 selected sources and one corresponding T05 edge
from each source to its declared target. Use the [T306 inputs](../reference/fixtures/T306/method.md)
for categories, production rate and build cost. Keep the shorter
[T376 selection](../../tools/differential/INDUSTRY.md) unchanged.

Use `plan --family industryUpgrades` and the T376 ordinary and observed
scripts, seed 9821. Batch on the flat field except for naval factories,
which use the beach. Use this order and sort by source ID within a class.

1. Upgrade four tier-two headquarters per domain, land, air then naval.
2. Upgrade four tier-two mass extractors. In another trial use the three
   shield upgrades followed by the remaining tier-one air factory.
3. Upgrade four support factories per domain in the same domain order.
   Split each sorted group into two pairs. Place both same-faction,
   same-domain tier-three research headquarters first. Keep them active
   while upgrading their two support factories. Each headquarters issues
   one uninterrupted order for the fastest base tier-one mobile product
   of its faction and domain. Break ties by ID. Require a surface vessel
   for a naval product.

Use four disjoint source and product pairs per trial. At tick 12 issue
the declared commands. Pause each upgrading source at tick 30 and resume
at tick 45. Use one cap for both arms and all reductions of each batch.
Budget 200 ticks plus the largest estimated duration rounded up to 50
ticks. A duration is ten times product BuildTime divided by source
BuildRate. Retain the headquarters in a support-source reduction. Reject
unknown or stale jobs, missing costs, missing slot counts, ambiguous
headquarters and unavailable edges.

Compare both players' observable results, state, scheduled checks,
orders, entries and markers through the cap. Keep later rows, missing
reports and observer effects separate. The T376 entity census must
show actual work, a constant in-progress fraction over all 15 paused
samples, progress on that same entity after resume and completion.
Report interrupted and completed operations separately. Compare the
numeric point and clock probes on both sides of the hold. A matching
blocked command supplies no completion evidence. Preserve first
differences and reduce to a single upgrade before changing a provider.
