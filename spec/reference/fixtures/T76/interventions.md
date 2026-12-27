# File substitutions on three FAF 3840 recordings

On each [T06 field](../T06/runs.tsv), supplying only the indicated generated
files reproduced the full generated control F. Restoring just those inputs
in the generated provider reproduced the reference R. Both results cover
every byte of the state, computed check, army 0 view, ordered entry and
registry files, including output after beat 60.

| Field | Selected files | Matched F | Matched R | Changed entries in F through 60 | Later |
| --- | ---: | --- | --- | ---: | ---: |
| final1 | 15 | 06all | 06omitAll | 1,027 | 242 |
| final2 | 3 | 01ABD | 01omitABD | 131 | 35 |
| final3 | 7 | 02all | 04omitAll | 1,011 | 82 |

These sets suffice for the observed comparisons. Smaller sets may work.
The observations leave the responsible model and motion fields open.
They cover short local playbacks with no natural end. They establish
neither a game outcome nor compatibility with the live service.

## Reading the comparisons

R and F are the plain series 01 [controls](identity.md). R uses original
data for files outside the retained packages. F uses generated sim-30
data with the [C12 models](../T75/recipes.md). Of those two models,
every field read UEA0001 and none read XSB2301.

A numbered pass combines its two-digit batch with the trial label.
For example, `03F` selects one clip on final1.
The [file key](interventions-files.tsv) assigns letters separately on
each field. The [runs](interventions-runs.tsv) list the exact selections,
including both uses of `all` on final1.

Of 53 substitutions, six matched R, three matched F and 44 matched
neither. The `check50` column names the first pass on that field with
the same computed check at 50. The `equivalent` column uses all five
files instead. Every pass matched R at check 0.

In 26 passes at least one entry differed from both controls.
The [intervals](interventions-effects.tsv) retain every such value
comparison. A row covers one entity update `e` or unit update `n` and
one hexadecimal ID over inclusive beats. At each beat, passes in
`matches_F` shared F's changed value. Each other column groups passes
with a distinct third value. Unlisted passes matched R. A dash marks
an empty group. Group numbers carry no meaning across keys or beats.
The key order, other lanes and army digests stayed fixed.

### final1

* `03C`, `03M` and `03O` each matched R. Adding M to N or BCN left all
  five files unchanged. C mattered in combination. `05ABDEFGHIJKLNPQ`
  matched F at check 50 but differed on `e 50000011` at beats 56 through
  71. Adding C in `06all` closed that gap. The same difference appeared
  in `05BN` and disappeared in `05BCN`.
* `03all` included M and O and omitted P and Q. It missed F's changes
  to `e 00000074` and `e 00000075`. Q alone also changed
  `e 0000006c` and `n 00000074` at beats 14 through 47, where R and F
  agreed. PQ reproduced F on both target keys without those extra changes.
* The single clips in `03E` and `03F` produced third values on all 203
  affected rows. Together in `03EF` they reproduced F on those rows.
* I and K separately reproduced F on the rows they changed. `05HIK`
  left 116 third values on three entity keys. `06HIJKL` reproduced F
  on all 225 affected rows.

### final2

The UAL0401 model B and walk clip D each gave a different third value
on `e 50000007` at beats 13 through 54. BD matched F on that key.
AB retained B's difference. Omitting AB reproduced D's five files.
The UAA0310 model A accounted for the other two changed keys.

### final3

The URB0304 model A reproduced 812 changed rows on 18 keys. For URL0402
the model and clip interacted on `e 5000000e` at beats 13 through 62.
The URL0001 pair interacted on `e 50000000` at beats 12 through 58.
Each pair reproduced F on its key. Each single input gave a third value
during the interaction.

## Reconfirming the result

Run `node --test interventions.test.mjs` here with Node 24. The public
test rebuilds the T06 reference prefix and registry digests. It checks
the substitutions against the input inventories and compares the
equality groups implied by the intervals with the [file digests](interventions-streams.tsv).
A fresh native check requires the assessor's private inputs.

1. Follow the [T76 procedure](controls.md) with the pinned reader,
   nine retained FAF packages and original synthetic field. Check the
   [input identities and coverage](interventions-controls.tsv). The
   launchers compare the map and recording before and after playback.
   The receipts let us recheck the initial hashes. They omit the
   post-playback hashes. Keep authorized reference data
   read-only and follow the [evidence rules](../../rights.md).
2. Resolve each basename through positive [T06 reads](../T06/access.tsv).
   Use the [sim-24 inventory](../../../reproduction/sim-24.tsv) with
   [sim-30 changes](../../../reproduction/sim-30-changes.tsv) and C12.
   In the file key, `model_source` describes the reference level-zero
   model even for a clip. `selector_rows` counts [grouped model queries](../T06/model-queries.tsv)
   on that field. O was a read control without a recorded selector.
3. Use reference residuals for `none` and generated residuals for `full`.
   For `only`, change just the listed letters to generated files.
   For `omit`, restore just the listed letters to reference data.
   Verify each selection by actual reads. Check the generated mesh and
   clip hashes against the inventory or C12. Compare sorted reads, maps
   and opens by kind and normalized name with R. Keep repeated accesses.
   Each pass mapped one residual blueprint twice. The five auxiliary
   operations cover initialization, recording, terrain, save and script.
4. Check the [registry](../T02/registry.tsv) and every ordered entry.
   Use SHA-256 over each complete native file with final CRLF. Use the
   first 61 state lines for the live prefix. For `keys_sha256` retain
   beat, lane and ID. For `rest_sha256` retain complete rows outside
   all changed intervals. Keep native order, single spaces and LF after
   each row in these two projections. Compare full files directly before
   crediting a match.
5. Count differences against R through beat 60 and later separately.
   The runs give first and last changed entry beats. Each R matched
   [all 61 states and both checks](../T06/samples.tsv). F differed at
   every live state from 5 onward and at check 50. Only final1 and final2
   [stored a report at 50](../T59/a29-coverage.tsv). The reader computed
   both checks on final3, where ten substitutions differed at 50 despite
   exit 0. Across all substitutions 37 exited 1 with one mismatch each.
   All 59 passes had eight other warnings, including a nil
   `GetPreference` call, and one traceback. No reader reported a crash.
   The error-line count excludes the startup warning and traceback.
