# T351 | Mixed action bindings on sim-91

Use mixed-91.tsv after mixed.tsv and mixed-87.tsv through mixed-90.tsv.
Its SHA256 is cc01eccddc5b6f29d1034c996ef4a0cf279df69e4a67ef46e8bf77c02cf9c6f9.
The sim-91 manifest SHA256 is
52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e.
This is a structural comparison of signed local action inputs. A
matching digest alone gives no evidence of an active controller,
a particular attachment read or a gameplay outcome.

## Reproduce the comparison

1. Join actions.tsv to roster.tsv by ID and group the mixed model and
   clip pairs by group. Resolve repeated group 326 for XRB2308 and
   XRB2309 once, after checking their model, clip and timing agree.
   There are 68 entries covering 67 distinct pairs. The reference
   gives FAF 3840 units.nx2 priority over units.scd. The candidate
   gives the identical retained package priority over generated
   content. Check reference units.nx2 and units.scd against
   providers.tsv, and check retained units.nx2 and meshes.nx2 and
   every generated input used against the installed manifest.
2. For each numeric model slot check the reference parent, signed
   rest XYZ and WXYZ, and any public selector against controls.tsv
   for the resolved model and scale. Keep the slot number fixed.
   Resolve each side's track by exact case-sensitive match with
   that side's own binding at the slot. Check frame count and
   duration bits. Verify each reference channel's signed key digest against
   channels.tsv by group and slot, including the distinction
   between an absent binding, rest, constant offset and motion.
3. Hash the bound track as seven little-endian binary32 components
   per frame, XYZ then WXYZ, with no header and no quaternion sign
   adjustment. Count two absent bindings as none, a missing
   candidate as omitted, a candidate alone as extra, identical
   digests as exact and any other bound pair as different.
4. For a retained model, pin the complete generated action SHA256.
   For a retained action, pin the first 32 hex characters of the
   SHA256 of the generated slot name encoded in UTF-8. Reject
   duplicate group, slot and pin combinations. Verify every
   eligible old pin against the fresh comparison. Write a new
   record only when the pin is new, even for a public name.

All 1,661 eligible slots were recomputed across 66 pairs. Of those,
1,343 matched existing pins and 318 required new pins. The 318 include
265 slots with an existing public-name comparison and 53 previously
unobserved. For the retained actions in groups 378 and 382 the changed
name digest applies only to slots 2 and 3 respectively. The other
six slots in each group still match their old pins.

## New rows

| Group | Unit | Exact | None | Omitted | Different | Extra | Formerly unobserved |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | DEL0204 | 19 | 1 | 0 | 0 | 0 | 8 |
| 8 | DEL0204 | 19 | 1 | 0 | 0 | 0 | 8 |
| 9 | DEL0204 | 1 | 1 | 17 | 1 | 0 | 8 |
| 55 | UAB1301 | 1 | 4 | 0 | 1 | 0 | 1 |
| 99 | UAS0103 | 1 | 2 | 10 | 0 | 0 | 0 |
| 100 | UAS0103 | 11 | 2 | 0 | 0 | 0 | 0 |
| 170 | UEL0401 | 50 | 5 | 27 | 1 | 0 | 16 |
| 174 | UES0201 | 1 | 38 | 0 | 0 | 0 | 5 |
| 281 | URS0302 | 34 | 4 | 0 | 0 | 0 | 0 |
| 324 | XRB0204 | 0 | 1 | 8 | 0 | 0 | 3 |
| 343 | XRL0403 | 22 | 17 | 0 | 4 | 0 | 0 |
| 378 | XSB2204 | 1 | 0 | 0 | 0 | 0 | 1 |
| 382 | XSB2304 | 1 | 0 | 0 | 0 | 0 | 1 |
| 442 | XSS0201 | 1 | 1 | 10 | 0 | 0 | 2 |
| Total | | 162 | 77 | 72 | 7 | 0 | 53 |

The seven unequal bound channels are DEL0204 group 9 slot 2,
UAB1301 group 55 slot 1, UEL0401 group 170 slot 38 and XRL0403
group 343 slots 2, 5, 8 and 11. The previously unobserved entries
resolve to 21 exact, 5 none and 27 omitted. The new omissions are
group 9 slots 9–11, 13–16 and 18, group 170 slots 12–17, 40–45,
68 and 69, group 324 slots 1, 3 and 4, and group 442 slots 7 and 8.

## URA0107 and remaining coverage

The T295 landing group 195 generated digest remains
298a6ef0e62b7cdd53516f57c6078f972c88284d7c2ec81a382f334bd5caf982.
Takeoff group 196 remains
2d3ecd124bd886e5c9a8368a7bbd60775ab07350f9d894a48880edbf0a0fafac.
Each has 22 exact and 14 none. Keep their 72 mixed-90.tsv pins.

Group 194 URA0107 idle has no generated action and no observed
reference read in this inventory. The 36 reference slots verify
against the declared keys. The ordinary missing-action rule gives
22 omitted and 14 none. There is no candidate digest to pin.

For validation, include only the new rows alongside the prior
evidence in an in-memory copy of the existing audit. Require the
other 12,959 comparisons unchanged. Across 545 action entries the 13,012
channel comparisons are 5,994 exact, 2,942 none, 3,107 omitted,
950 different, 19 extra and zero unobserved.


Some entries reuse a group. Counting each of 482 groups only once
gives 11,428 slots, including 5,401 exact, 2,698 none, 2,651 omitted,
659 different, 19 extra and zero unobserved.
