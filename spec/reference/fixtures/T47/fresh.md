# Fresh flight model test

Use sim-21 manifest `419a5f04497a059d571c9a605cd211952c5de0b1dd22d08062cab8a5aab4ed60`. Verify the installation, use independent native tool copies and accept no custom script, lead change, or gameplay input. Use the map order in [plan.json](plan.json), with unchanged synthetic participants and settings. For the A30 field keep 28,000 as the stop beat. For A29 use the [56,000 extension](../T33/extension.md) from the start. Require exact equality of both serialized match inputs with those from the first sim-11 runs. Mark early termination, incomplete verification report coverage and failure to decide the game as distinct problems, and apply the same strict rules as T33.

## Watchdog for long runs

Expose the external stage timeout from [T33](../T33/timeouts.md) in the local verification tool. The optional trailing pair `--timeout-seconds N` selects a whole number of seconds from 1 through 7,200 inclusive. The default remains 900 seconds. Validate explicitly supplied values in both the command line and programmatic entry point before any output is created. It may appear before or after one optional `--lead-ms N` pair, following all paths. Reject duplicates, unknown parameters, missing values, whitespace, signs, fractions, leading zeroes or exponent notation. Do not pass the timeout to the game, record it in a match or change the input bytes, speed, lead, stop beat, result logic or exit conditions. Preserve the time allowance as a run-level receipt next to the plan. Apply it separately to server and reader. Keep the original process error and diagnostic data on timeout.

Use 7,200 seconds for each process in this separate T47 test. An unreached watchdog conveys no simulation evidence. No partial recording may be promoted.
