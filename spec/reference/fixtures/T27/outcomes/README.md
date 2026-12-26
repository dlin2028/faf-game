# T27.4 synthetic beam comparisons

The native replay tests changed only the generated URL0001 level-zero model. They used synthetic variants of the T07 field and the T09 observation method. The reference readers matched each live recording at every beat and scheduled check. Each packet observer matched its ordinary reader within the live interval. The assessor checked the mounted model, the complete 5,334-entry registry and observer focus -1. No private recordings, coordinates or launch files are included.

## Findings

F2 and F3 had the fewest different states on the 14 trials common to every model. Both differed on 246 of 968 states, compared with 340 for F1, 316 for F4 and 625 for sim8. All four candidates first differed on T09 at beat 55, when the commander moved.

F4 matched 13 of 16 additional starts through the stop. Against F3 it fixed 364 state differences and seven checks there. On the original 17 trials F4 fixed 36 state differences and introduced 194. Three withheld cases account for 156 of those new failures and all three new failed checks. No candidate matched every case.

## Reading the results

`models.tsv` identifies the generated files by SHA256. `shared.tsv` covers the 11 disclosed original trials and 16 additional ordinary starts. `withheld.tsv` uses anonymous case IDs for six original verification trials. F1 used only the first three of those six and did not run on the additional starts. Later candidates used all 33 trials. Treat the additional starts as development cases.

In `summary.tsv`, `original` combines the tested shared and withheld trials. The `common` subset contains the same 14 original trials for every model. Those subtotals overlap. Compare `common` across all four candidates. Compare `original` and `additional` separately for F2 through F4.

* `bad_states` counts different published states through the live stop. `bad_checks` counts failed independent checks at beat 0 and multiples of 50. A dash in a first-difference column means none. The native reader's own mismatch count can miss failed checks.
* Startup covers beats 0 through 3. `passing_start` counts trials with all four states equal. `passing` requires every live state and scheduled check to agree. Position and rotation counts refer to beam updates. A single update can differ in both.
* `beam_changes` and `commander_changes` count different current transforms. `fields` counts different binary32 components. A changed entry hash can outlast a changed transform. `other_entries` counts changed view entries outside the beam update.
* Fixed and added counts in case and summary tables use sim8 as the baseline. In `pairs.tsv` they compare the named models on common trials only. A fixed value now agrees with the reference. An added difference previously agreed. A component can regress when its state already differed.

## Validation

Run `node validate.mjs` and `node --test validate.test.mjs` in this folder. The validator checks the table digests in `pins.json`, trial coverage, comparison arithmetic and totals. Tests also exercise incomplete or altered input. Successful validation establishes consistency of the screened results. Repeating the native observation requires the private recordings and dependencies.
