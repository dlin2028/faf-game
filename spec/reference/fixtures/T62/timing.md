# Correct the survey sampling offsets

The first script requested WaitTicks(5) in a new thread and sampled at 5, then used delays 5, 15 and 30 and sampled at 9, 23 and 52. Retain this as a pilot with a timing error. To realize the [scheduled samples](survey.md) at 5, 10, 25 and 55 use the original initial wait and subsequent arguments 6, 16 and 31. Confirm the observed game tick on each side. Do not silently relabel the earlier run.

The initial numeric predicate compared the Lua type of GetEntityId directly with `number`. It failed for all 40 samples. The pinned scfa-re implementation at `src/moho/entity/EntityLuaFunctions.cpp` in cfunc_EntityGetEntityIdL returns a decimal string. In the repeat measure the return type, whether tonumber succeeds and whether the identifiers for the ten live test occupants are distinct. Do not export the identifiers. Count of zero also applies to the empty control. Compare the observations in the two processes.

For the repeat place the common [sample code](sample.lua) first, then declare local kinds as a Lua array in the specified order with lowercase names and double quotes, comma separators without spaces and LF at the end. Use the empty table instead for the control. Append [the survey entry point](survey.lua). Use UTF-8 and one final LF for each fragment.
