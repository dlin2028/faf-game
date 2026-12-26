# Replay the second Albatross Cut and Whelk Shoals changes

The sim-20 manifest is `090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965`. Against sim-19 it changes only six binary models. DRA0202 has a second measured level of detail that retains the new slot. The other four changed paths are each level zero. Recheck the authored families [independently](../../../inventory/check-generated.md). Require 5,236 files in the non-map check and identical map data across the two packages.

Use [the fresh and historical protocol](../T33/reporting.md) with these cases.

* Read the unedited A11 and A14 recordings from sim-11. Keep the two ordinary reference playbacks of each recording as separate data streams. Use a fresh process for each new read.
* For the first comparison mount only the updated models on the earlier provider. Include names from T35 A11 and A14. Also include the T35 A02 and A06 models and both A02 and A06 follow-ups from T41. Those two units have other measured calls on these fields. Finally include the five positive T42 controls in A11, B11 and C11. Take the union of the exact level zero models and only the changed sibling levels that were already specified for these units. Include each path once. A missing access remains a zero. Do not use T40 additions or add an alias for a missing model.
* Use the complete sim-20 provider for the second pair. Preserve the current rule package, inputs, speed and original reader for both comparisons. Report all checksum differences, earlier or absent endings, path use, errors and unresolved calls. Do not expect setups with different model sets to be in sync.
* Generate two new matches on the full sim-20 provider, in A11 then A14 order. Require the same seed, match bytes, settings, player order, timing defaults and tools. Reopen the recordings. Compare each against its own server. Keep the old failures and note whether previously observed calls continue to issue errors. A different game history can skip a call entirely.

These are new authored maps. Success has no implication for the original fields, other players' installations or other engine versions.
