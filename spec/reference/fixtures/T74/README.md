# T74 · Isolating the first state difference on final4

Use one unchanged [T06 final4 recording](../T06/runs.tsv) with the pinned scfa-re reader and FAF 3840. The four-way test asks whether changing the XSB2301 model alone reproduces an error, and whether restoring it removes the same error. Apply that question separately to each entity update, the full published state and the scheduled check. The [follow-up controls](controls.md) address two further units. The [results](findings.md) cover all thirteen readers.

The [first comparison](../T71/attachments.md) still differed at state 5 and check 50 after the lookup repairs. In [T06](../T06/model-queries.tsv), three final4 models had named collision-beam requests. [Only XSB2301](../T06/access.tsv) used an installation model. DSLK004 and XSS0201 came from the retained packages. The [T06 scenario](../T06/build-inputs.mjs) creates the units at tick 5 and offers moves at tick 9. XSB2301 received no move.

## Procedure

Preserve the T06 synthetic Creation Lab terrain, save, descriptor, script, seed 9821 and single sandbox AI. Pin the reader, recording and sim-30 manifest. Use one fresh private directory per local pass. Keep the test field first and the nine retained packages in their original order. Change only the specified residual providers. Positive data operations must confirm each selection. The authorized assessor uses existing read-only reference data. Publish only screened measurements under the [project evidence rules](../../rights.md).

Use observer focus −1, army 0 view packets and the standard check schedule. Collect the [T11](../T11/README.md) state, check and ordered entry streams with native blueprint order and file access diagnostics. Require the complete T02 registry, both reports, the original recording identity after each pass, no crash and a native verdict consistent with the computed checks. Match R against T06 through beat 60 inclusive. Keep reader output after beat 60 separate. Reject an observer if any of its five output files differ from its own clean pass.

| Pass | Generated input | Reference input |
| --- | --- | --- |
| R | None | All residuals |
| A | XSB2301 alone | Remaining residuals |
| B | All except XSB2301 | XSB2301 alone |
| F | Full sim-30 | None |
| C | UEA0001 alone | Remaining residuals |
| D | Effect sphere01 alone | Remaining residuals |
| E | UEA0001 and effect sphere01 | Remaining residuals |
| G | XSB2301 and UEA0001 | Remaining residuals |
| H | All except XSB2301 and UEA0001 | XSB2301 and UEA0001 |

Repeat R, A, B and F with the observer. At the end of the creation loop, call `GetEntityById` with each witnessed decimal ID string 72, 73 and 1342177284. Require the same text from `GetEntityId()`. Record each unit key where available and match the handle against the scenario's registered actors. Describe its parent the same way. Where both methods exist, also record `GetLauncher()` and `IsEnabled()`. Sample again in a forked thread after `WaitTicks(46)`. Verify actual ticks 5 and 50. Keep numeric strings intact. The object ID prefix alone cannot establish a beam.

## Evidence and verification

Run `node --test evidence.test.mjs` in this fixture with Node 24. The tests use the public project tables alone. They recompute the published state, check, registry and selected record hashes. They compare the measured identities of the other streams. A fresh native run needs the private recording and assessor setup.

* [Inputs](inputs.tsv) identifies the recording, reader, manifest, synthetic files and three generated models by SHA-256. The model identities come from the [sim-24 inventory](../../../reproduction/sim-24.tsv) with the [sim-30 changes](../../../reproduction/sim-30-changes.tsv) applied. Use the level-zero model with a positive T06 data read. For sphere01 select the effect model.
* [Runs](runs.tsv) uses series 1 for R, A, B and F, series 2 for their observers, series 3 for C, D and E, and series 4 for G and H. Provider columns use R for reference and G for generated. The others column covers remaining residuals. The equivalent column names the series 1 reader with identical measured files.
* [Streams](streams.tsv) gives SHA-256 over whole native files, including the final CRLF on each. [Coverage](coverage.tsv) separates the original live interval and later records for every run. The entry lanes c, u, e, n, d and x count entity creations, unit creations, entity updates, unit updates, deletions and erasures respectively.
* [Samples](samples.tsv) gives published states, the e lane of each view and computed checks. [Updates](updates.tsv) gives every e record of the three affected IDs in native order. [Comparisons](comparisons.tsv) counts differing rows and records their first and last beats. A dash marks an absent value or inapplicable field.
* [Slices](slices.tsv) uses single spaces between fields and LF after each row, without a header. Keys retain beat, lane and eight-digit hexadecimal ID. Selected entries retain these fields and the digest for each row in updates. Remaining entries retain every other complete row. Remaining view removes only the e digest from each view line. Entity lane retains beat and the e digest.
* [Objects](objects.tsv) gives the four observers' decimal IDs and reported unit keys. A registration key requires the exact handle in the scenario list. A missing key, unqueried flag or unavailable launcher appears as a dash.

For the original four-way comparison, run `node compare.mjs <directory>` on the assessor's screened numeric rows. Use one folder per arm R, A, B and F. Keep only beats 0 through 60, in native order. Supply `states.txt`, `checks.txt`, `views.txt` and `entries.txt` in the formats written by `--state-digests`, `--digests`, `--view-packets 0` and `--view-packets-entries`. The comparator checks the T06 reference prefix, the T71 mismatch pattern and pairwise differences. It labels XSB2301 as X. Compare actual entry values at beats 5 and 50. The public tests exercise this comparator with a three-entry projection and synthetic view fields. Retain the complete native files privately for independent checks.
