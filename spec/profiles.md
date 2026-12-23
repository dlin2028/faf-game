# Data profiles

Each seat selects an init script before loading simulation data. Use the same scfa-re version, match and map on both sides. Supply no patches to the engine's checksum handling.

* Standalone uses only the new data root. The engine must load no installed game content. A participant can use this profile with no game directory present.
* Installed custom uses a local install for the session and simulation runtime. Mount the project's original map, rules and runner resources first. Expose the installed game archives below them. Exclude the standalone simulation bootstrap so we can identify the installed runtime. Both sides should run the same custom rules. Record fallbacks, hooks and the native digest for every test.
* Installed catalog uses the installed rules and simulation with a custom map. Do not substitute the Switchyard catalog in this profile. An unmodified reference game does not know the Switchyard unit identifier. Use a stock mobile identifier only in the compatibility fixture. Compare a stock catalog peer against an independently bootstrapped session and keep any failures visible.

For a positive result, verify which files the engine actually opens and require the launch and gameplay evidence in [the match specification](arena.md). A user-supplied data dependency must be visible in the profile. Never add a silent fallback to local retail data.
