# T59 lookup observations

The four sim-26 recordings produced 1,195 selector errors on 27 model and selector pairs across 22 actors. Seventeen pairs on 15 actors needed new T06 measurements. Each reference lookup hit, and each sim-26 lookup missed on the same path. Ten distinct pairs had matching earlier measurements.

| Field | Native observations | Errors | Ordinary misses | Pairs | New controls |
| --- | ---: | ---: | ---: | ---: | ---: |
| [A29 Outer Beacon](a29.md) | 10,429,502 | 1,100 | 3,240 | 25 | 16 |
| [A52 Saltwind Expanse](a52.md) | 5,134,716 | 91 | 1,410 | 4 | 0 |
| [A07 Garnet Steps](a07.md) | 2,003,167 | 2 | 784 | 1 | 0 |
| [A28 Longswale](a28.md) | 2,266,319 | 2 | 1,120 | 1 | 1 |
| Combined, counting each pair once | 19,833,704 | 1,195 | 6,554 | 27 | 17 |

All four A52 pairs also occurred on A29. The expected name alone cannot identify the actor. For example, five A29 models requested `Contrail_Right`. All supplied actor identifiers agreed with the native calls. The observer and positive model reads resolved the 117 warnings that omitted the actor. No invalid result, ambiguous owner or unattributed selector warning remained.

## Repeats and controls

The original strict verifier passed all four games. Each plain and observed repeat exited successfully. All live and shutdown states, scheduled checks, reports, ordered registrations, reader warning categories and end markers agreed with the original for the covered intervals. Each isolated repeat added one private profile startup notice. The field reports preserve differences in repeated file operations. Every reader used the same set of operations and paths after normalizing the tool and profile directories for its case.

The new [A29 controls](a29-lookups.tsv) and [A28 control](a28-lookups.tsv) account for 432 errors, including two A52 requests. Earlier controls covered 760 errors from T57, two from T53 and one from T63. The T53 and T63 negative arms used different provider editions. All four games here used sim-26.

Each of the 20 short control runs used a private profile. The observed and plain arms agreed within each provider. The two providers first differed at state beat 5 and check beat 50. Eight sim-26 arms exited with status 1 after one recorded mismatch. The final3 recording had no report at beat 50. Its two sim-26 arms exited with status 0 even though the computed check differed from the reference. No short control reached natural game end. These controls establish lookup validity only.

## How to read the evidence

Each case has its own recording and match identities, exact outcome beats, interval lengths, status counts and error sequence. The receipts give each exit status and first difference. A dash indicates an absent or inapplicable value. The original server covers the live interval only. The reader state hashes include shutdown. The sequence hashes cover the ordered failed calls, report timeline and status totals.

In the error order and stack tables, `group` is the one-based data row in the corresponding requests table. The `reported` column records the native actor. The `log_actor` column records the actor in the warning. The T57 `log_api` column covers Create and Get bindings. The stack tables also check other names at the same comparison frame, including `HideBone`. Each access difference records a changed count on one path. A source group can appear more than once.

The model query tables list zero-based slots only for new reference hits. The target tables use `prior` for the failing provider result. Each prior table identifies earlier exact measurements by study, case, model, name and T06 test. T63 completed the shared control before the T59 control pass. The A52 and A07 control tables have headers only because every pair had a control.

## Verification

Run `node validate.mjs` to check the portable file identities, frozen sequences and joins. Run `node validate.mjs ..` after installation to also check source identities against the catalog, T06 records, bounds and earlier controls. Run `node --test validate.test.mjs census.test.mjs` for rejection tests and a separate reconstruction of the census from the tables. A full native repeat still requires the original private inputs.
