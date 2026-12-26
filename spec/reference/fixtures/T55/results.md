# T55 · Authored clip checks

Both diagnostic walks passed all eight tests in [contact.test.mjs](contact.test.mjs) on Node.js 24.24.0. The tests ran on regenerated data and on the two saved files. The saved files match [the frozen digests](variants.tsv). A separate run under the Node permission model allowed reads only in the T55 directory, the project generators, and the reference specification. It allowed no writes.

The generator rebuilt G0 and G3 in memory. Both digests match T38's `travel-receipts.tsv`. The sim-26 manifest lists the same F8 and G0 identities at the requested paths. The check used the manifest alone. It did not open a packaged asset.

## Motion

Each clip has 12 tracks and 21 keys per track. The two clips preserve all seven moving rotations from G3. The other five tracks use the authored F8 rest rotations. All quaternion components match exactly, including signs. The rotation interpolator takes the same inputs throughout the cycle.

The independent decoder checks the displacement of every direct child against the analytic lift at each key. It also composes all 24 slots at 21 keys and 620 intermediate points. The composition starts with the animated base. Each foot uses its own rest hip height as the denominator.

| Measurement | A | B |
| --- | ---: | ---: |
| Minimum normalized footprint height at keys | −0.000678 | −0.000678 |
| Maximum normalized footprint height at keys | 0.161120 | 0.161121 |
| Unsupported sampled instants | 0 | 0 |
| Largest non-root component difference against G3, model units | 0 | 0.000000954 |
| Largest sampled sole tilt between keys, radians | 0.00003948 | 0.00003948 |

The sole tilt at the keys is below 0.00002 radians. Between keys the higher tilt is common to both clips and G3. The tests use normalized linear quaternion interpolation and round the composed positions and orientations to binary32. The test uses its own rotation math. Its results do not predict bitwise equality in the native engine.

## Contact between samples

A separate calculation bounds ideal continuous interpolation of each foot. The leg rotations use the X axis. Let `q(u)` interpolate adjacent quaternion keys linearly on a unit interval. Let `d` be the length of their difference and `m = ‖q(0)‖ - d`. The test requires `m > 0`, consistent signs, and constant keys in the near-equal branch.

The pitch is twice the argument of `(w,x)`. Its first derivative has magnitude at most `2d/m`. Its second derivative has magnitude at most `4d²/m²`. The test sums these bounds down the chain. With parent angular speed bound `s`, angular acceleration bound `a`, link length bound `r`, and local translation speed `v`, the link contributes at most `r(s² + a) + 2vs` to the height's second derivative.

For a subinterval of width `h = 1/32`, a second derivative bounded by `M` limits the deviation from the secant to `Mh²/8`. The test adds 0.00000001 model units for numerical roundoff. It checks both endpoints and this margin on each subinterval. At least one foot has an upper bound below −0.0041 model units throughout each subinterval. Both feet stay above the normalized depth limit.

This estimate concerns the interpolated authored links. It excludes engine masking, other controller writes, terrain, and native rounding. The corruption tests catch a missing base pitch, omitted displacement or compensation, a floating stance, a tilted sole, and malformed keys and headers.

## Native status

This first stage preceded the [native comparison](native-findings.md). The tests establish two distinct generated inputs for [the comparison protocol](README.md). They do not establish changes in helper creation, beam updates, checks, or T04 behavior. Keep production unchanged. The level-one model cannot bind the two added tracks at slots 18 and 19.
