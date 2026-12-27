# T124. Test the basis and spacing of the extra ship joint

[T123](../T123/findings.md) found 15 front and 88 aft helpers
through fixed tick 43. The last aft helper failed at west 8.
Test two hypotheses independently. A different choice of axes
can change the rounding order. A coarse grid of helper turns can
also skip feasible inputs between samples. Keep all T83 placements,
public readings and every [T123 assumption](../T123/method.md)
except the explicit changes here. Use no new reference input.

## Test 1. Rotate the helper axes by a half turn

Use the entire original grid with both named controls. Start from
the T123 definitions of A and B, corresponding to the identity basis.
For each row of the table below substitute A′ = A ⊗ G and
B′ = G⁻¹ ⊗ B. B ranges over **all** binary32 terminal choices as
before. G is the exact positive half turn about the named axis
or identity. Each of the four products is just a signed permutation
of its input. For A = (a,b,0,0) and B = (w,x,y,z) use this table.

| G | A′ | B′ |
| --- | --- | --- |
| I | (a,b,0,0) | (w,x,y,z) |
| X | (−b,a,0,0) | (x,−w,z,−y) |
| Y | (0,0,a,b) | (y,−z,−w,x) |
| Z | (0,0,−b,a) | (z,y,−x,−w) |

Keep P on barrel 4 or 6, before A′. Always evaluate the actual
substituted chain for the predictions. In exact real arithmetic
A′ ⊗ B′ equals A ⊗ B. In binary32 the partial sums can differ.
Check the signed permutation by direct multiplication on basis
vectors, mixed-sign choices and the independent frame implementation.

At fixed 8, P ⊗ A has only W and X components. Substitution
permutes those two values and their zeros before the last product.
For each output of the last product, the only two possibly nonzero
terms have the same magnitudes and signs after substitution, up
to their order. A binary32 sum of two terms is commutative here,
counting both zeros as equal. Derive and check this for all four
outputs and all four bases. Use the exact unfiltered T123 fixed
boxes and transform their axes. Reverse both endpoints on negation.
Apply the length test in the **new** component order. Never filter
out boxes by a failed identity-basis length test before substitution.
At other headings re-evaluate every resulting box against the
direct product with the actual parent, with final normalization
only. Check the first different output for each non-identity basis
on at least one direct example where an effect is observed. Retain
a failed or redundant change as a result.

## Test 2. Refine the angle

Use each pair's **own** 15 or 88 identity-basis grid centers
admitted through the first three headings under the mesh bound.
Recompute the sets from the calculation. Check the previous
prefix counts and first witnesses. Do not select centers or
refinements by angular error. Exclude the separate named controls
from center selection.

For each center x take the closed interval of 256 neighboring
binary32 ranks on either side, including the center itself.
Intersect with [x − 2⁻²⁵, x + 2⁻²⁵] and the original grid's
endpoints. Merge coincident X values before counting. Recompute
a = round32(√(1 − x²)) in binary64 at **each** refined x. For
each x test this a and each of its immediate two binary32
neighbors above and below it, keeping positive W only. Reject
any A′ outside the mesh norm rule. Test the four basis choices
on each. The 33 allowed final factors at fixed 8 and the mesh
and tight B′ bounds still apply. Report the five W choices
separately. The subset at offset zero on original grid points is
a repeat. Do not add overlapping counts to those of test 1.

## Score and preserve

* Keep direction and position separate. Labels, weights, hierarchy
  of unaffected controls, pitch assignment, actual heading order,
  initial transients and public identity checks stay as in T123.
  Reject an altered relationship, changed order of terms, a
  normalization between links or an imputed missing reading.
* For every pair, test, basis, grid or control, W offset, length
  bound and heading prefix preserve the number of helpers tried,
  number with at least one terminal and number of admissible pairs.
  Order grid choices by X before substitution, named controls
  separately. Record the first feasible X and lexicographically
  first B′ for each nonempty row. Recheck every such witness with
  [T82](../T82/frame.mjs) at every applicable original reading
  including repeats and both objects. Reject first-witness
  disagreement even when the totals agree.
* Check I against **all** T123 counts and first choices. Test both
  absolute norm boundaries, intervals crossing zero, changed basis
  signs and full synthetic fits at oblique headings. Verify the
  counts independently. Report partial execution as incomplete.
  No search terminates at a first fit. Do not tune against opaque
  hashes or introduce runtime case distinctions.
* State which assumption each success or exclusion uses. Any
  complete fit would need its own frozen XYZ proposal, a reserve
  heading and gameplay checks as specified in T123. Do not change a
  package or assign an update value from this computation.
