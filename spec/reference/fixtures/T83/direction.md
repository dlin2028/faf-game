# T83 · A constant terminal turn cannot match both headings

With the [independent ship](README.md) and its retained idle pitch,
**no constant rotation at any of the four terminals reproduces the
published WXYZ components at both fixed tick 8 and east tick 43**.
The result holds even if each terminal can choose its own rotation.
Changing a terminal's displacement cannot change this calculation.

The [screened readings](flight-observations.tsv) cover four placements.
At 8, 43 and 50 the four disabled objects still have parent and launcher
81. Both objects in each pair report the same direction. Exclude the
startup transient at 5. Use the actual ship orientation at each reading.
Require equality of the signed binary32 components, treating both zeros
as equal. This tests the published values, without an angular tolerance
or a quaternion sign change.

## Assumptions

Keep our unweighted front terminals 14 and 15 under 4 and aft terminals
17 and 18 under 6. Keep the S31 traversing controls, weights, parent
links, motion and other design choices fixed. In the
[T82 calculation](../T82/frame.mjs) the direction chain reduces to the
ship, one common runtime pitch and the terminal. Every other rotation
on these independent chains is the identity. Use the S31 gameplay
orientation at fixed tick 8 for that pitch as specified in the
[initial protocol](README.md). This reproduces all 48 S31 readings.

The [model checker](../../../inventory/generated-models.mjs) permits
an absolute squared-length error of 0.0001 for stored rotations.
As a separate check, suppose a different **constant** runtime pitch
also lies within that bound. Of 421 such binary32 inputs that reproduce
S31 at fixed tick 8, only the specified pitch reproduces all 48 readings.
The constant-pitch assumption is specific to this idle calculation.

## Reproduce the exclusion

Run `node --test direction.test.mjs` in this folder. The
[test](direction.test.mjs) uses the ordinary gameplay table and the
independent frame calculation. It does not read models or recordings.

1. At fixed tick 8 the ship faces the identity direction. Before the
   final normalization, each component uses two rounded products and
   one rounded sum or difference. The other terms are zero. Each of
   those operations has absolute error at most 2⁻²⁴ because magnitudes
   stay below two. Thus the vector error is at most 6 × 2⁻²⁴.
   The allowed terminal length lies between 0.999949 and 1.000051.
   The retained pitch length lies between 1 and 1.00000002. Quaternion
   multiplication in exact arithmetic multiplies lengths. Even after
   rounding, the resulting length lies between 0.999948 and 1.000053.
2. The four squared terms and three additions contribute at most
   another 7 × 2⁻²⁴ of error to the squared length. The rounded square
   root and reciprocal therefore give a scale between 0.99994 and
   1.00006. The same bounds cover the separate pitch check with
   identity terminals. Try all binary32 factors in this interval,
   including an extra step at each end. For each component keep the
   complete range of inputs that round to the requested output under
   that factor. Require the four components together to generate the
   same factor.
3. Write the independent pitch as `(a,b,0,0)`. Here `a` is positive and
   `b` negative. For each terminal pair of components `(u,v)`, first WX
   and then YZ, the two outputs before normalization are `au − bv` and
   `bu + av` with rounding after each operation. The first increases
   weakly in both variables. The second decreases weakly in `u` and
   increases weakly in `v`. Use binary search on ordered float values
   to discard only ranges excluded by both extrema. Enumerate the
   shorter remaining axis and intersect both exact ranges on the other.
   Check the squared-length bound over every resulting box.
4. At east tick 43 each component before normalization remains
   monotone in each terminal variable separately. Its extrema therefore
   occur at corners. Bound the scale using each component's smallest
   and largest absolute value. Allow every combination of component
   and scale within these bounds. Every box still excludes at least one
   required component, even with this extra freedom.

| Pair | Boxes at fixed 8 | Allowed terminal rotations at fixed 8 | Survivors at east 43 |
| --- | ---: | ---: | ---: |
| Front | 10 | 94,209 | 0 |
| Aft | 135 | 8,978,433 | 0 |

Further changes confined to constant terminal rotations cannot close
this gap under the stated assumptions. Keep any position result
separate. A different composition or controller would require a new
design and independent validation. This check establishes no behavior
under fire, no cause for a simulation mismatch and no peer agreement.
