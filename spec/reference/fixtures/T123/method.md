# T123. Can a second joint orient the four idle ship objects?

The [single-joint test](../T83/direction.md) ruled out a constant
terminal rotation under our operating pitch on XES0307. An extra
joint changes where binary32 rounding happens, even when the two
local rotations almost cancel. Test this on the existing public
measurements before proposing any mesh change.

## What stays fixed

Use only the [T83 gameplay readings](../T83/flight-observations.tsv),
the [T82 arithmetic](../T82/frame.mjs) and our independently designed
ship. Check the sim-34 level-zero mesh against the [S31 identity](../T83/models.tsv).
Confirm that the four terminals, their proposed helpers and their
links have no other descendants or skin weights that the change
would move. Preserve 19 slots, all names, the root, each traversing
control and every original weighted link. Consider this hypothetical
arrangement only.

| Pair | Operating barrel | Helper for each object | Terminal for each object |
| --- | ---: | --- | --- |
| Front | 4 | 8, 9 | 14, 15 |
| Aft | 6 | 10, 16 | 17, 18 |

Number objects from 1342177281 to 1342177284 in table order. For
each site in fixed, near, east, west and each tick in 8, 43, 50,
require the S31 and R ship readings to agree. Require parent and
launcher 81, disabled objects, equal directions within each pair
and the tick 5 startup behavior in [T83](../T83/findings.md).
Keep XYZ separate from WXYZ. Convert each printed component to
the nearest binary32 using the T83 procedure. Count signed zeros
as equal. Require the printed quaternion sign and all four exact
component values. Never match by angle, distance, sign inversion
or a checksum. All these observations are calibration.

Let H be the actual ship direction, P the S31 front object's
direction at fixed tick 8. Put P on **4 and 6**, including after
the insertion. Moving P to the penultimate joint would assign it
to the helper. Each earlier rotation is the identity. Let A denote
the new helper rotation and B the terminal rotation. Give each pair
its own A and B, constant across both members and every placement.

Use the T82 equations throughout. If R is a parent and L a local
rotation, write R ⊗ L for the result of `compose(L,R)` there.
Form ((H ⊗ P) ⊗ A) ⊗ B in that order. Round each product and each
sum or difference to binary32 separately. Normalize once at the
end. The factor is the rounded reciprocal of the rounded square
root of the four rounded squares summed from W through Z, rounding
after each addition. Round all final component products. Keep the
independent T82 implementation for direct checks.

## Finite family and scoring

1. For each integer j from −32,768 through 32,768 take x = j × 2⁻²⁴
   and A = (round32(√(1 − x²)), x, 0, 0). Compute the square and
   difference in binary64. Add P and its conjugate as two named
   controls. Count the 65,537 grid points and the controls separately,
   even for coincident values.
2. B may use any binary32 components in [−2,2]. Use the stored
   rotation check in [T83](../T83/direction.test.mjs), absolute
   error of the squared length at most 0.0001, with unrounded
   products added in binary64 from W through Z. Require this for
   both A and B. Additionally report the subset with B error at
   most 2⁻²². Do not allow an unbounded rescaling.
3. Restrict the final factor **at fixed tick 8 only** to the 33
   consecutive positive binary32 numbers centered on 1, counted
   by representation. This is an explicit limit on the search.
   Apply no scale restriction at other headings. Keep the unique
   heading and direction tuples after checking every repeated one.
   Use fixed 8 first, east 43 second, then the remaining distinct
   cases in site and tick order. Require all 12 readings per object.
   Report the first case with no survivors if any.
4. For each pair and class of A report how many A values have at
   least one admissible B and how many (A,B) pairs satisfy each
   prefix. Use integer counts. Count each A and B once per prefix.
   Record the first surviving example in grid order followed by
   P, then its conjugate, breaking ties by WXYZ numeric order.
   Keep the tight length subset separate. Preserve a zero count.
   A failed search excludes only these choices and this calculation.

## Enumerate without skipping small components

At fixed 8 the parent P ⊗ A has the form (a,b,0,0) with a positive.
For each allowed factor k enumerate the exact binary32 preimages
of the four targets under rounded multiplication by k. Retain a
tuple only if its computed scale equals k. Use ordered float ranks
with the two zeros merged. Check that preimage bounds include the
endpoints and exclude their neighbors wherever present.

The two planes WX and YZ each give the same rounded equations for
the corresponding components u,v of B. The outputs are
round32(round32(au) − round32(bv)) and
round32(round32(bu) + round32(av)). Invert these independently
as in [T83](../T83/direction.md). For positive b negate b, v
and the second output, then restore v and reverse its limits.
At zero b invert the two multiplications separately. Use both
monotone extrema to narrow each interval. A limit on the number of
narrowing steps must leave an enclosing range. Enumerate the
shorter axis and intersect the two exact constraints on the other.
Retain all disjoint boxes, including singletons.

Combine the two planes. Bound squared length by the nearest and
farthest absolute values on each axis. Split an ambiguous box until
classification is exact. For another heading the parent is fixed.
Each pre-normalization component is monotone in each B coordinate
separately. Enclose its range using all corners. For the scale
use the farthest and nearest absolute values of those component
ranges in the same binary32 evaluation. Include zero for a range
crossing zero. Bound each final component with both ends and both
scales. Discard only a proved exclusion. Accept an entire box
only if every enclosed output rounds to its target. Otherwise
subdivide by float rank until decided. A resource limit leaves
an incomplete result. Never treat a cutoff as zero survivors.

## Falsification and follow-up

Reproduce all 48 S31 directions without helpers. With the identity
helper and wider T83 scale bounds, recover both [T83 counts](../T83/direction.md)
at fixed 8 and both exclusions at east 43. Verify the zero,
positive and negative b cases against direct enumeration on small
ranges, including a crossing of zero. Check representative box
corners against the frame routine. Include synthetic constant pairs
that survive every heading and trials with altered order, premature
normalization, changed input or sign. Have a second calculation
check the full counts independently.

A surviving rotation supplies no translation. In particular the
[single lateral displacement](../T83/findings.md#a-separate-obstacle-in-the-x-coordinate)
already fails on the third object. Before using a new layout,
specify translations with the new rotation chain and the full
[bind rule](../../../changes/2026-12-26-full-frame.md). Freeze the design
and require independent oblique headings, consecutive turns, full
ordinary and observed streams and unchanged unrelated behavior.
An object pose alone cannot establish [ordered update equality](../T98/findings.md).
No original assets, model measurements, private reference files or
new bindings are used in this calculation.
