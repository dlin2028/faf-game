# Reproduce the T55 comparison

## Check the screened evidence

Use Node.js 24 in this directory. Run these commands after the author places [the variant identities](variants.tsv) beside these files.

```powershell
node --test native-facts.test.mjs
node native-validate.mjs .
```

The first command checks the portable tables, including corruption controls. The second also compares the tables with adjacent T30, T38 and T39 receipts. Neither command reads recordings or launches a game.

## Repeat with authorized private inputs

Use [the frozen order](native-plan.md). The measures below require the same private synthetic recordings and the existing authorized local runtime. [T30](../T30/methods.md) defines the base setup and marker fields. [T39](../T39/findings.md) defines the two fixed delays. Do not make a new recording or run a server.

1. Match each recording, map, save, scenario, command settings and three prepared scripts to [the input hashes](native-inputs.tsv). Check the live stop reason, stop beat and state count. Use the three original T39 script variants for each case. The two travel cases use the original T30 scripts.
2. Check [the reader, registry, model and walk hashes](native-sources.tsv). For each new arm, place just the generated F8 model and one generated clip in a fresh overlay. Use `units/url0001/url0001_lod0.scm` and `units/url0001/url0001_awalk02.sca`. Keep the existing private initialization. Mount the case directory above the base and the overlay above the case.
3. Use a fresh private working directory for each pass. Isolate preferences, profile, app data, temporary files and vault there. Run the pinned reader locally with these arguments. The capitalized placeholders name local files or folders.

```text
--replay RECORDING --focus -1 --view-packets 0 views.txt
--view-packets-entries entries.txt --blueprint-order order.txt
--disk-trace access.txt /init INIT /prefs PREFS
/nosound /notelemetry /nobugreport /nosteam /log LOG
--digests checks.txt --state-digests state.txt
```

4. Require the correct field, save and script accesses. Confirm a read of each selected model and walk, correct provider, 5,334 entries in T02 order, two armies and the chosen focus and packet lane. Verify warp and order markers. Check movement, building, focus and unit births to establish command acceptance. T39 explains why the delayed build marker itself returns zero.
5. Check that the live interval contains one state and view per beat starting at zero and one check every 50 beats. Discard playback after the live cap. Check each of the six packet lanes in `cuendx` order against its declared count and ascending identifiers. Reject duplicate keys. Match the clean control to live states and checks. Require no crash. A positive mismatch count must correspond to exit status 1 and that many checksum warnings. Require exit status 0 with zero mismatches.
6. Before the supplemental script runs, confirm public births of units 2 and 3 and their omission from ordinary army activity. Require the clean and both observed passes to agree on all four output streams. Verify shared observations exactly. The supplemental pass supplies the final public observations. Keep the original T30 commander start sample on travel only. Never extend a helper observation beyond its first sample.
7. For a saved pass require the same checks, verify its initialization and recompute the recorded stream identities. Compare with [T38](../T38/travel-passes.tsv) and [T39](../T39/passes.tsv) where each applies. Compare prior failure counts and first differing beats with the earlier tables. Use no saved arm on another recording.

## Read the results

[Passes](native-passes.tsv) identify each triplet of clean, army and supplemental runs. Read codes describe model then walk. R means original and G means generated. Use SHA-256 of the ordered UTF-8 rows with a final LF. The combined pass hashes the four digest lines for state, checks, views and entries in that order. The delay prefix repeats that calculation through beat 166. Activity hashes two digest lines for economy and activity in T30 marker order. Events hash the ordered `u`, `c`, `d` and `x` entries in families 0 and 1.

[Orders](native-orders.tsv) separate movement, construction, focus, creation and first observation beats. [Warnings](native-warnings.tsv) compare each pass to the corresponding unchanged control. Added and removed counts exclude checksum warnings.

[Deltas](native-deltas.tsv) compare both arms against the unchanged control on that recording. Join states, checks, views and economy by beat. Join entries by beat, lane and ID. Join activity and focus by beat and unit. Join observations by beat, event and unit. For the union of all three key sets, prior and next count failures before and after the change. Fixed and gained count restored and newly failed keys. Both counts persistent failures. Changed counts persistent failures with different values. Direct counts fixed, gained and changed together. Missing and extra refer to the second arm relative to the control. Each first field gives the earliest such beat or a dash.

The beam stream contains family 5. Other contains all remaining entries. Within other, birth_updates and later_updates count lane e for helpers 2 and 3 at creation and afterward. Remaining excludes these two sets. Before_birth covers the primary beam update in the ten beats preceding creation. Creations are lane u of events. Focus is the focus field of each activity row. First_helpers contains only the two initial helper observations within samples. These subsets overlap their parent streams. Do not add their counts to the parent totals.

[Entries](native-entries.tsv) group direct differences by lane and public identity. [Checks](native-checks.tsv) give the two failure flags and the direct inequality flag on every scheduled beat. A direct inequality can coexist with two failures.
