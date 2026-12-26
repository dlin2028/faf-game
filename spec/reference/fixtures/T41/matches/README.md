# Following the first four fixes

The [six-file replacement](reads.tsv) on top of sim-11 includes changes from both [T35](../../T35/first-round/results.test.mjs) and [T41](../../../../changes/2026-12-26-follow-on-effects.md). All four historical games diverged. On Juniper Fault the [first overlay](../../T35/first-round/differences.tsv) differed for 24 states in two short intervals and matched every scheduled check. The second overlay differs on 4,702 states and 94 checks. No original game result was observed in this second reading. A model lookup fix can affect simulation.

For the [fresh games](fresh.tsv) the native reader matched every live state across 50,140 samples and all 1,005 scheduled checks. The Glasswater Narrows recording again lacked the report for 13,200. Three other recordings passed. Lacuna Basin still issued a selector warning once on each side. The history comparison on Juniper Fault has 221 different computed checks with 220 native warnings. The report for 11,800 follows 11,806 advances. The new reader saw game end at 11,799 and stopped after two more states. See [the separate notice list](notices.tsv).

Run `node --test results.test.mjs` here. All findings are local to the [specified manifests](builds.tsv).
