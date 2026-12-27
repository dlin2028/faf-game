# T125. Does the ship name alone change play?

On the [four T122 ships](../T122/method.md), slot 32 separated the
first two [full histories](../T117/findings.md#separating-the-ship-joints).
Slot 38 split each group later. Each substitution changed a name
and a physical record at once. Test them separately on each of the
four edges. Use the authored URS0201 and its observed callers only.
This experiment changes no production data.

## Four choices per slot

Work on the [sim-33 background](../T115/inputs.tsv) with both
older aircraft. Use the T122 B and S installations as donors.
Require the four T122 controls to match [these identities](../T117/inputs.tsv)
and their [complete histories](../T117/streams.tsv). For short controls
require the [T122 inputs](../T122/actor-runs.tsv), [roles](../T122/actor-roles.tsv),
[states](../T122/actor-states.tsv) and [deliveries](../T122/actor-reports.tsv)
to agree before comparing a variant. A two-letter code selects slot 32 first and slot 38
second. The first column below is a **single slot** choice.

| Choice | Label source | Record source | Meaning |
| --- | --- | --- | --- |
| B | B | B | Older spare |
| N | S | B | Name only |
| P | B | S | Physical record only |
| J | S | S | Whole new joint |

For each slot use all four choices with the other slot fixed to
B and again fixed to J. This gives twelve distinct configurations.
BB, JB, BJ, JJ are T122 B, C, H, S respectively. Reuse their
closed observations. No other control can stand in for a missing
observation. The experiment does not test two partial joints together.

1. Apply the [T122 binary and release checks](../T122/method.md#derive-and-admit-the-installations).
   Freeze the original header except for the three absolute offsets
   at 8, 16 and 28. Preserve the other joints in slot order, vertex
   and index streams and all weights. At the selected joint take
   the label spelling from its label source. Take bytes 0–91 and
   96–107 of its 108-byte record from its record source. This keeps
   that source's local translation and rotation, parent, inverse
   bind and trailing fields together. Offset 92 is always the new
   absolute label pointer. Require parents 0 for B records and 1,
   5 respectively for S records. No parent-only or rounding edits.
2. The label source alone selects the length and offsets. In the
   [T122 size table](../T122/method.md) read B or P as old and N or
   J as new. Require the two intended spellings, all padding zeros
   and each label pointer, vertex offset and index offset. Rebuild
   each variant in both directions. Undo either partial intervention
   independently. One physical step must preserve length and affect
   only its selected record. One name step must preserve every
   record after masking only the absolute label pointers.
3. From the independent specification, choose the same spelling,
   local joint and parent before encoding. Recompute inverse binds
   and encode all bytes. Require both methods to predict identical
   SHA-256, length, joint start and complete manifest bytes for all
   twelve choices before the first deployment. Reject misassigned
   donors, changed controls, name and parent swaps, stale pointers,
   changed inverse binds, a lost sign bit, a changed following stream
   and a non-ship manifest edit. Require 12 distinct file identities
   and 12 distinct manifest identities.
4. Keep independent, full, link-free copies of the eight additional
   private installations. Use the same T122 provider suffix.
   Verify all 6,500 files and the manifest before and after each
   native role. Seal the tools, algorithms and case order. Use the
   pinned FAF 3840 packages and scfa-re executables. Never modify a
   donor. Use private scratch, logs, profiles and recording paths.
   Stop a role on input drift. Retain all failures.

## Predict before observing

For each row the first and last entries in the four-way comparison
are earlier controls. The two inner entries are new. Compare all six
pairs inside each row. The hypothesis is that the name alone accounts
for the earlier differences. Predict P follows B, and N follows J,
at the tested slot while the other slot stays fixed. Require equality
of states and computed checks for the **entire live interval**
even if winners agree.

| Change | Comparison order | First land split | First air split | First match split | First match check |
| --- | --- | ---: | ---: | ---: | ---: |
| 32 on old 38 | BB PB NB JB | 21 | 74 | 21,518 | 21,550 |
| 32 on new 38 | BJ PJ NJ JJ | 21 | 74 | 21,518 | 21,550 |
| 38 on old 32 | BB BP BN BJ | None | 11 | 25,500 | 25,500 |
| 38 on new 32 | JB JP JN JJ | None | 11 | 26,972 | 27,000 |

Here a split compares a name from B with one from S. Land and air
refer to automatic fire. Require hold to agree throughout. For air
with slot 32 changed require the [T122 return to equality](../T122/actor-findings.md)
at states 81–113 and differing check 100. Compare shutdown rows,
unilateral Advances, omitted reports and delivery positions separately.
For attacks, predict equal ordered actions and require each live
army-zero packet and its ordered entries to follow the assigned
control. Score these predictions separately. For an actual string
request for one of the new names require N and J to resolve its slot,
B and P to miss. A query on N can read the older placement. Count
new, missing and numeric calls separately. Silence gives no result.
Retain all other actor events and failed names, especially `Torpedo_L`,
as observations without a predicted count.

## Qualify the attacks and full matches separately

Use the [T122 short controls](../T122/method.md#predict-and-test-the-short-attacks)
with the exact Relay, clock, four attack inputs, tool roles, focus
values, speed, seed and stop limits. Run Relay and the clock before
the four attacks on each new kit. Reproduce the strict rejection and
permit only the pre-begin profile warning and five-line stack from
that role's Relay control. Compare every comparable pair of roles
on each recording before inferring a donor match. Do not waive a
gameplay fault. Require the clean 221
live states and five scheduled checks per attack, registrations,
active ship and input provenance. Inspect native lookups, positions,
emitter and projectile observations, layer changes, callbacks and
health separately. Preserve the 0–170 and 171–220 comparisons, all
commands and reports with positions, later rows and first and last
differences. A changed delivery position alone is a recording difference.

For the full game use the [ordinary T117 procedure](../T117/method.md)
on each admitted new installation. Use A29, seed 4165, speed 10,
eight AI seats, native default lead and cap 112,000. Record and
play each game on its own kit. Do not mount a diagnostic script or
supply commands. A failed combat prediction is no reason to omit a
sealed match. Require the predicted states and checks first through
21,600 and 27,000, then through the earlier live end of each pair.
Check report coverage, command bytes excluding reports on the common
interval, recording SHA-256, unequal intervals and recoveries,
unmatched tails, warnings, individual results, timing, end and
winner using [the earlier distinctions](../T117/findings.md).
For complete donor reproduction also require equal verified end
beats, result order, result strings and times, build counts by
army, winning team and winning armies. Retain an independent
strict recording verdict on each role.
Apply [T120](../T120/method.md) once to any new eligible stop and
keep both verdicts. An unobserved ending remains unknown.

Independently reopen the evidence and recompute all comparisons.
Report each failed prediction even if another measure agreed.
A name effect does not prove where an emitter belongs. A physical
effect does not identify which field caused it. No outcome here can
supply an original transform, qualify different maps or establish
exchange with an ordinary player.
