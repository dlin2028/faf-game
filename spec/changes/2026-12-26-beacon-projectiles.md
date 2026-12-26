# Two further flight models

Apply [T47](../reference/fixtures/T47/README.md) after T40. Record each request with its read path in the access ledger. Both p02 and p03 resolve in sim-20. Retain their existing single models and T40 evidence. Only p01 and p04 require additions. Each has one root and SCM version 5. Do not add a new request, redirect, blueprint, trigger, motion, level or behavior. These are our designs. Only the engine path and the two header integers come from a model measurement.

## Shape

Use positive Z for the forward axis. Dimensions are fractions of the model envelope. Attach every point to joint zero. Use the existing octagonal missile body with half length 0.386, radius 0.071, the color break and tapered cap at the forward third, an illuminated exhaust and the standard paired stabilizers. Keep the existing seed rule for short vertical vanes.

* The p01 path ends in `caamissilenanite01_lod0.scm`. Give it two bright bands with centers at Z = 0.09 and 0.16. Each is an octagonal cylinder starting 0.012 behind and ending 0.012 ahead of the center, radius 0.082 tapering by factor 0.94, light sides and painted ends.
* The p04 path ends in `cifcorsairmissile01_lod0.scm`. Use a pair of swept wings centered on the XZ plane. For sign s = −1 then +1 draw a beam from (0.049s, 0, 0.095) to (0.228s, 0, −0.168), width 0.039, depth 0.028, taper 0.58 in the paint material. End each with a light cylindrical lamp of radius 0.012 from Z −0.185 to −0.151 at X = 0.228s.

## Checks

Verify the request-to-model relation from the two independent controls, including lookups that already work. Reject an alias with the wrong model, absence of the prior positive read, a fabricated path for a negative control, an unpaired provider, or a new header inserted for a covered model. The ledger must now account for 1,436 SCM files. Require valid geometry, one root, the same axial length, and a distinctly larger X span on p04. Verify every other authored model path and retain the independently encoded sim-20 evidence.

Repeat the four requests on the revised provider. Test both original recordings against the isolated two-file overlay and against the revised provider. Report positive model accesses, warnings, state and check differences, different terminations and any missing evidence separately. Play fresh games on the two fields. Preserve the original settings and seed, with the longer T33 A29 limit allowed. A stage timeout or a match without a result cannot pass the full replay test.
