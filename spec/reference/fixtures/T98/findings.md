# T98 · The terminal changed the cargo position

Changing only the attachment from dock to plain moved the cargo
one binary32 step in negative X at ticks 9 through 15. This held
with both rail motions. Detaching after the reading at 12 preserved
that displacement. All four position predictions held. The final
prediction about the published state failed at beat 9.

## Position measurements

Use the [fixed method](METHOD.md) and [original plan](plan.json).
One step here is 2⁻¹⁷ world units. In [samples](samples.tsv),
add rail and cargo steps to their respective base X columns in
the plan. The two residuals count steps relative to the measured
rail X minus four. The owner points agreed by index and by name.
The three shorter offsets rounded separately left no residual at
dock. The single offset at plain left −1. All sampled readers
repeated the server's 98 events.

| Attachment and rail | Cargo at 9, relative to 95 | At 10–15, relative to 93 |
| --- | ---: | ---: |
| DB · dock, base | 0 | 0 |
| PB · plain, base | −1 | −1 |
| DF · dock, fine | 0 | −1 |
| PF · plain, fine | −1 | −2 |

At 8 the cargo was still at X 120 when sampled. The first reading
with the owner as parent is at 9. At 13 through 15 the cargo reports
itself as parent. Its X remains fixed while the rail moves to 101
at 14. The test establishes neither the instantaneous attachment
position nor a universal sign.

## First missed prediction

For the [six comparisons](comparisons.tsv) the state, army 0 view
and ordered updates differ on exactly the same beats. Each changed
view differs in the update column only. Each contains exactly one
changed entry, the parcel with key `e 00000002`. All ordered keys
agree. Both clean and sampled readers give the same result.

* Changing the selector at fixed motion changed beats 8–32.
  Changing only the motion changed 9–32. DB versus PF changed 8–32.
* For PB versus DF, the last comparison, the prediction was 8
  alone. The measured differences were 8 **and 9**. Live rows
  10–32 agreed. The scoring procedure stopped with failure in
  both reader modes. Keep this negative result.

The observed cargo positions first coincide again at 10.
A rule using only that next reading to predict equality of the
previous published beat fails here. A retained previous position,
a motion term and another field of the same parcel remain possible.
None is identified by an entry digest. A useful new falsifier would
vary prior motion while holding the same current and following
positions, with a second convergence time held back.

## Admission and limits

* The [12 roles](roles.tsv) used a sampled writer, clean reader and
  sampled reader in each case. Each clock recorded 33 rows with
  setup wait 4. The same pre-begin preferences fault recurred once
  per role. All initial unqualified checks refused it. The exact
  unrelated control for each role qualified that exception. Keep
  the fault open. All seven warnings matched the earlier role after
  accounting for the path of the empty preferences file.
* The first DB clean verifier rejected an identifier with an internal
  space. Preserve that failed attempt. Split at the first space only,
  require exact ordinal and full identifier, then check the original
  registry digest. The same recording and reader evidence passed.
  Each of the eight registries had 5,344 rows including 45 identifiers
  with internal spaces. All eight readers consumed both meshes and
  the clip.
* All [recordings](streams.tsv) ended after a forced stop at 32.
  DB, PB and DF contain 33 advances each. PF contains 45. An extra
  review initially assumed 33 in every file. Counting the frames
  through physical EOF resolved the discrepancy. The last six
  columns give the first extra beat, extra packets and extra entries
  for each reader past their common boundary. There were none.
  Compare all shared tails within a case. Exclude post-32 rows from
  comparisons across cases.
* The lone report covers beat zero before the attachment. No
  desync or finish conclusion follows. A second parser reconstructed
  all packet columns, ordered keys and nine-digit position readings,
  independently confirming the rejection. Use [RUN.md](RUN.md)
  and the public tables to check this synthetic FAF 3840 example.
  The sign challenge needs a separate receipt and new actors.
