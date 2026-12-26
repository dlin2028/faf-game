# T57 lookup results

The two sim-26 games produced 645 selector errors across ten distinct model and selector pairs. All had positive reads and unambiguous calls. [March of Terns](a30.md) accounted for 634 errors. [Whelk Shoals](a14.md) accounted for 11 and shared two pairs with March of Terns. The observers also counted 2,491 ordinary negative tests and no invalid operations.

Nine new [validity checks](a30-lookups.tsv) resolved on the reference and missed on sim-26. One pair had an [existing T53 measurement](a30-prior.tsv). Its negative arm used the earlier sim-25 override. Each field supplied independent native error evidence. No unrequested name was tested.

## Reading the tables

Each case has a separate recording, input identity, trial verdict, outcome table, warning order, playback comparison and request table. In the error order tables, `group` counts the data rows of the corresponding requests table starting at one. The group records the native actor in `reported`, the actor in the warning in `log_actor`, and the caller at the comparison frame in `log_api`. A dash denotes an absent observation or an inapplicable field.

The access tables keep the original counts and both repeated counts. The differences tables record one row per operation and path whose count changed. All affected model reads matched. The number of calls to a specific operation can differ even when every state and sampled check matches.

In the target tables, `prior` records the failing provider's result. The separate prior tables cite earlier exact controls. The model query tables record zero-based reference slots for new confirmed hits. The lookup tables preserve both providers' measured results and logged validity. The short controls measure lookup validity only. They establish no claim about gameplay compatibility, movement or appearance.

## Verification

Run `node validate.mjs` and `node --test validate.test.mjs` in this directory. After installation, `node validate.mjs ..` also checks the project catalog, T06 identities, bounds, and earlier measurement and control records. The validator checks table digests and recomputes counts and joins. Repeating the native comparisons requires the original private recordings and local tools.
