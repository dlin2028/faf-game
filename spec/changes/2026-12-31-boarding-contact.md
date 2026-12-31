# T612 · Foot contact while boarding

Investigate the [T602](../reference/fixtures/T602/README.md) Fourteen
extra decal addition at beat 12,250 and removal 40 beats later. Hold
the two native recordings, reader build, settings and Neroxis inputs
fixed. Keep the original edition receipts unchanged. Test a fresh
candidate with and without a single functional change on URL0001.
Treat the discrepancy as an effect difference unless a state, check
or result differs.

For each of the left and right footprint selectors on URL0001 resolve
numeric slots 20 and 23 and follow the parent links to zero. Validate
the common scale, local translation and WXYZ rotation of all nine
distinct controls against [controls.tsv](../reference/fixtures/T612/controls.tsv).
Check the live walk (241) and separate transport actions (239, 240)
even if one contribution is paused or changing direction. A walk
comparison by itself cannot establish the contact condition. Retain
both original body transforms and owner-relative height at any extra
contact. Distinguish the script observation tick, completed beat and
time of the terrain query. Check the upward reset as well as the
downward crossing of 0.1 local height. Confirm the duration and the
terrain-dependent effect actually requested.

For the intervention, preserve the rig, action durations and frame
counts. Use [channels.tsv](../reference/fixtures/T612/channels.tsv)
for the six contributing parents 1, 3, 4, 12, 13 and 16 on each
transport action, replacing the corresponding local samples at their
existing bindings. Each component is one or N big-endian binary32
words for N samples. Expand singletons before checking SHA-256 of
the frame-ordered little-endian XYZ WXYZ values. Keep the exact
root. Both footprint endpoints follow their respective parents and
have no additional local contribution. Omit the two synthetic endpoint
channels on each action. Retain all other bindings in order. Do not
change walk, visual geometry, contact threshold, callback or decal
lifetime. Reject a wrong parent, unexpected endpoint, duplicate
binding, changed source edition, count, raw word or channel digest.

Compare ordinary uninstrumented reads first, then inspect selective
contact observations. Measure an independent short boarding example
on flat ground to test transport behavior outside the long match.
Separate a changed pose from a changed terrain query, random draw,
event count or live check. A different footprint or restored equal
counter alone cannot prove complete release compatibility.
