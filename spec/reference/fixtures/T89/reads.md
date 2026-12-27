# T89 · Separate path membership and repeated operations

The second audit reopens the fixed 49 pairs. It initially expected
every selected model once. At SCMP_038 the old and new R traces each
contain seven repeated palm model reads. The old and new M traces
contain ten. The selected paths are the same. Another part of that
audit compares positive operations on the nine shared FAF packages
after removing private roots. It finds one script difference in
each of four pairs, all on the same path
`lua.nx2/lua/editor/threatbuildconditions.lua`.

**Subsequent correction.** The first historical filter recognized
only the later location of the FAF packages. Including the actual
earlier root restored the historical X1MP_012 R mapping. The
[survey](survey.md) retains the original observation, the corrected
comparison and the repeats. The prediction below records what was
tested before this correction.

## Requalification

Test two possibilities. A stable effect of the data selection
predicts identical extra operations for the same recording and
reader profile. Variable scheduling or shutdown can instead change
an access without changing the measured live state. The trace has
no per-beat timestamp. Access alone cannot establish a gameplay effect.

Repeat both R and M in fresh profiles on SCMP_038, X1MP_003, X1MP_005,
X1MP_012 and X1MP_017 in that order. Use the [paired protocol](README.md)
and the same complete state and check comparisons as in the [tail
test](tails.md). There is no overlap between these two repeat sets.
Use an independent scan to compare each pair to the earlier T02 and
sim-28 read logs.

* Require identical inventories for the independent providers.
  On SCMP_038 compare counts for all ten repeated model candidates,
  then membership and repeated reads for every other identifier.
* X1MP_003, X1MP_005 and X1MP_017 first showed the extra FAF mapping
  on M. They agree with the corresponding older reader observations.
  X1MP_012 now shows the mapping on R only. Both historical readers
  omitted it. Predict the R mapping will vary if delivery rather than
  an input is responsible. A repeated difference for this build still
  cannot explain the historical exception.
* Report complete unsimplified operation counts, hashes and the exact
  mapping flag separately. Test equality of every remaining positive
  FAF operation with multiplicity. A differing full hash stays unequal.
  Keep metadata and list operations distinct. A different operation
  outside either identified class blocks attribution. Require all
  matching registrations, script fault checks and outcomes of the
  live comparisons before interpreting a data dependency.

An alternate seed or a recorded command that outlasts the cutoff
can independently test whether the mapping follows a live action.
Keep the path and the complete measurements as diagnostics. Do not
derive a map or alter code to match a single access.
