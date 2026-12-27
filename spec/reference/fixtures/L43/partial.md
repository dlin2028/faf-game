# L43. Keep a measured difference when a later sample is missing

The [first comparison plan](method.md) ran W32, a016 and A16 in
order. Each pair agreed. Independent recounts checked 201, 133 and
271 receipt values respectively. Before starting A29, review found
a defect on synthetic inputs. A change in state 50 followed by a
missing state 51 at end 49 returned 1, losing a measured difference.
A changed check at 50 followed by the same missing state returned
1 as well. The first program also skipped the entire comparison
for a stopped reader. Preserve the first three results privately
under seal
`d92a353e6b80b64ba3feff78ff67643f7c5d9546102f3832bf57f2d948cf116f`.
That program is superseded. No A29 or stopped pair ran on it.

## Qualification rules

Repeat the sequence with new outputs after correction. Keep all
four predictions. Add the stopped control after A29. Use the
[T118 pilot](../T118/plan.md) start A01-8-00, file
`3669cf28fb90db4c006e9fca43103063a28861351d7a001fdf74f1cf78d825ee`
on the A16 installations. Predict 84 Advances, 87 states, two
checks, no confirmed end and exit 1.

* A natural end E needs at least E Advances. Permit [equality](../T43/terminal.md).
  With no positive end use the [bounded interval](../T110/a29.md)
  through the number of Advances A, including zero, for sample
  comparisons. Require A + 3 rows. Keep the two later beats
  separate. Do not call them post-victory. Score delivered payloads
  against available computed checks and record positions. Report
  gaps through A separately. Do not infer a final live beat, a
  required report at a forced stop or complete coverage. A known
  different payload, bad ordering, invalid delivery position or
  measured unequal state or check still gives exit 2.
* Compare the validated prefix of each lane up to its first bad
  or missing row. For the two rows after each boundary compare
  values only at common beats. A missing later sample alone is
  incomplete. Any measured difference overrides that uncertainty
  for the verdict, including one in a different lane. Keep
  uncertainty about the outcome independent.
* Require the simulation resource generation actually read to be
  `606cdcc464c9d167`, the same one mounted. Reject a prefixed
  hard error, crash, timeout or conflicting control record on
  another stream. Keep the verified mismatch lines and summary
  counts. Exercise all of these refusals with synthetic copies.

An unchanged pair of stopped reads remains incomplete. Include a
corruption that changes only a stopped state and one that changes
only a stopped report. Require the first affected beat in each.
