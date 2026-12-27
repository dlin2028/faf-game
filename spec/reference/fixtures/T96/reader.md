# T96 · Entity update attribution

The [method](METHOD.md) requires updates for the parcel's own entity
ID. [T11](../T11/findings.md) identified the unfocused reader's entity
update key as `e`, with creation on `c` and deletion on `d`. Compare
the exact lowercase `e`, one space and eight lowercase hexadecimal
digits. Convert both decimal IDs canonically in the unsigned 32-bit
range. Require distinct IDs. Reject missing, reordered or mismatched
keys. A different lane with the same digits cannot support the claim.

The first offline fixture invented `u` for update. Its reader rejected
the measured load comparison after all three first beats were 8.
Preserve that verdict. The instrument error is testable independently
of load. Check that an unrelated earlier transfer or birth of a live
entity has an `e` entry for that entity where T11 expects it. Reject
the old assertion if an unrelated control supports `e`. Do not infer
the lane from which one happens to change. A token conflict with T11
or an ambiguous entity mapping stops the study.

Before the held test, compare the three completed arms by a second
reader from the raw log IDs and entry columns. Separately check
states, scheduled digests and packet rows. Test a wrong lane on the
right entity, an update on the wrong entity and an ID outside the
wire range. Keep the frozen method, all motion coefficients, both
predicted beat sets and the exact input and output files. A failure
after fixing the instrument still stops progression.
