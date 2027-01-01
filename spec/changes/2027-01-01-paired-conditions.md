# T649 · Scenario identity in combined comparisons

The T648 pilot produced four
zero-mismatch native reads. The report rejected them before issuing
a batch receipt because the two death times looked identical after
removing recording ID, probe flag and script hash. The same ambiguity
applies to the two tower timings in T640 and to the distinct storm
seeds in T637 and T638 when those families are combined.

Group jobs by the complete gameplay inputs. Retain the existing field,
mechanic and scenario settings. Include the effective match seed for
storm and shore death, the tower placement tick for rear and the kill
tick for shore death. Use the same resolver as the generated scenario.
Do not include a probe flag, recording hash or full job ID in the
condition key. A probe and its control must still compare across
different scripts and recordings.

Require at most one ordinary run and one probe per condition. Keep the
existing rejection for duplicate jobs and for a second arm with the
same gameplay inputs. Changing the input order must not change the
pair membership. Compare mixed conditions in one report and separately
to check that each pair retains its live, common event and ordered
results. Keep the original recordings, numerical controls and prior
reports unchanged. Roll this out independently with each family.
