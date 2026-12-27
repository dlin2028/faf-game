# T78 · Three isolated corrections at the original positions

**S02, S09 and S06** each matched the reference across all five native files and all accepted observations on their own field. Each changed one independently generated model over the reference. These [stationary trials](stationary.md) do not test the three changes together, a full generated provider with the changes or a new placement.

## Interventions

R uses reference data. C12 repeats the [T76 provider](../T76/identity.md). A trial named for a unit uses only its [sim-30 model](../T76/interventions-files.tsv) over R. The S trials replace that single model with the indicated proposal. Let d = 2⁻²⁴. Quaternion pairs below give W and X, with Y and Z zero. Counts compare ordered entries to R through beat 60 and after 60 separately.

| Model | Trial | Generated change | Live / later differences |
| --- | --- | --- | ---: |
| UEB0304 | UEB0304 | sim-30 | 56 / 11 |
| | S01, S01b | Downward quarter turn only | 56 / 11 |
| | S02 | Also add (0.000017, 0.17475, 0) in world units | 0 / 0 |
| URB4201 | URB4201 | sim-30 | 112 / 4 |
| | S03 | Center at height 1.2761173 | 112 / 4 |
| | S04 | Add (1 − d, d) at terminal | 112 / 4 |
| | S09 | Move that adjustment to turret | 0 / 0 |
| XRB2308 | XRB2308 | sim-30 | 56 / 4 |
| | S05 | (1, d) | 56 / 4 |
| | S06 | (1 − d, d) | 0 / 0 |
| | S07 | (1 − d, −d) | 56 / 4 |
| | S08 | (1, −d) | 56 / 4 |

Each isolated sim-30 input reproduced C12 on its affected updates. Every failed proposal produced a third value on every one of those rows. The [comparisons](stationary-effects.tsv) show no change to any other entry in the isolated runs. Separate rows cover the wider R and C12 controls, including final2.

## What changed

The [observer](README.md) sampled ticks 5, 8, 43 and 50. Stationary dependents first differed in the entry stream at beat 5. Their first sampled world differences came at tick 8. These are different observations.

**UEB0304 on final1.** Factory 82 stayed at (16, 16, 80). At tick 8 its dependent 1609564162 was at (16, 16, 80.3499985) under sim-30. Rotation alone gave (16, 16.3500004, 80) with the correct orientation. S02 reached the reference position (16.0000172, 16.5247498, 80).

**URB4201 on final3.** Objects 1342177288 and 1609564163 shared parent 67 and coincided at every sample. Only the first returned a launcher and a disabled flag. S03 corrected position. With S04 only quaternion Z still differed, 1.06683319e-05 against 1.06683328e-05, one binary32 step. S09 matched both objects.

**XRB2308 on final3.** The registered unit 96 was present at 5 and absent by 8. XRB2309 unit 97 reported projectile 268435456 as parent at 5 and 8. The projectile identified 97 as its launcher. At 43 and 50 the projectile was absent and 97 reported itself as parent. Unit 97's sampled positions agreed across isolated trials. Only S06 matched its reference orientation at all four ticks.

## Rejected observations and endpoints

Of 21 instrumented readers, 18 preserved [all five files](stationary-streams.tsv) without an observer fault. The first final3 R and C12 observers each recorded 11 objects before the discarded handle caused a script fault. Their files matched the plain controls. Both measurements were rejected. Repeating with the stored decimal ID recorded the missing objects explicitly.

The first S01 observer matched the plain state, check and registry files. Its view and entry streams were identical prefixes ending one view and 286 entries early. The fresh S01b pair repeated all five original plain files, including view 73. Both observers had the same receipt hash. Only S01b supplies the rotation-only world readings.

The failed isolated cases first differed at state and view 5 and computed check 50. UEB0304 differences ended at 71, with state 72 equal. URB4201 differences ended at 62, with state 63 equal. XRB2308 differences continued through state 63 and view 64. Every ordinary run has 61 live states. Final1 and final2 each add 12 states and 13 views. Final3 adds three states and four views.

Final3 stores only the report at 0. Its readers exited 0 even when computed check 50 differed. Final1 and final2 store both reports. Ten of the [40 readers](stationary-readers.tsv) exited 1 with one reported mismatch. None reported a crash or natural end. These are local FAF 3840 results only.

## Evidence

All 26 staged models matched the [input hashes](stationary-inputs.tsv) measured after the trials. Positive operations confirmed the selected paths. A profile groups exact matches of the five files. The selected entry digest covers the affected entity updates in native order. Its complement covers every other line. Both retain CRLF. Changed keys use space-separated beat, lane and hexadecimal ID in native order with LF endings.

Run `node --test stationary.test.mjs` here. For each accepted reader, apply [pose changes](stationary-poses.tsv) to the R values at the listed ticks. Append XYZ and WXYZ to each [object record](stationary-objects.tsv) without its wave column. Use seven dashes for a missing pose. Tab-separated UTF-8 rows with LF endings reproduce the observation hash. These tables include the other scheduled controls. Their interventions remain separate.
