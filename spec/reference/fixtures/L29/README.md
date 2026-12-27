# L29 · Isolate the map dependency on the two L27 games

See [the results and input coverage](findings.md).

Use the four untouched recordings of [L27](../L27/findings.md).
These include both desktop writers on both roles and two independently
sampled seeds. Keep the original [paired checks](../L27/compare.md),
order and outcome conditions. This is private, offline playback under
the [FAF 3840 scope](../../../GOAL.md). No new game, external service,
account, real peer, map override, conversion or desktop launch.

## Question

Does the standalone sim-32 provider reproduce these game streams
when the only additional data is the authorized, read-only reference
map? If it does, that would narrow a dependency on these two games.
It would still require an original installation input. A miss is
evidence of another problem or missing input. It does not by itself
tell us which file or behavior is responsible.

## Preparation

* Recheck both pairs against the [published receipts](../L27/cases.json)
  and the recorded reader end. Verify native bytes before and after
  each run. Preserve the two writers, commands, seeds, original reports,
  team assignments and self-destruct. Use the existing pinned headless
  reader, Lua archive and [sim-32 assembly](../../../forms/sim-32/edition.json).
  Use the ordinary version, features and 50-beat report period.
* The isolated assembly is separate from the installed game. Recheck
  all installed file digests. Confirm it has no matching stock map
  or alias in its manifest. Do not add a map or change that package.
  A missing declared map alone establishes no runtime behavior. Do
  not use a launcher to resolve or fetch it.
* Reuse the L27 identities of just the SCMP_012 map, descriptor,
  script and save files in the neighboring read-only map directory.
  Verify those inputs in place without copying them. Never use a
  temporary file, link, generated data, modified script, write request
  or output under that directory. Keep the original data out of
  public results and the build.
* In a fresh private profile for every attempt, use the nine pinned
  FAF packages in ordinary order followed by independent sim-32
  content and the single original map folder mounted at its normal
  path. Keep the normal FAF hook and no external protocols. Mount no
  original unit files, supplemental archives, cache, mods, desktop
  preferences or neighboring maps. Redirect all outputs and user
  directories privately. Use no telemetry, sound or network service.

## Native tests

For each of the four files use the L27 headless reader, focus −1,
ordinary two-player report verification, state and digest files,
Sync dump and lane lengths. Add the passive disk trace and registry
order. Keep verdict, native game end, both players' results and all
post-end samples. A failure to reach the game is distinct from a
different state. Repeat an incomplete or anomalous attempt separately.
Never change the recording, check interval, verification, provider
order, fixes, seed, map selection or clock to force a pass.

Require the actual map input reads from the declared mount. Check
every access origin, ordered registration and all model or effect
warnings. Reject undeclared input, timestamp or hash changes, crashes,
new script faults and a missing comparison. Record any missing
optional lookup and distinguish a query from a successful read.
Recheck installed and map identities after all four tests.

## Compare

For each file compare live state rows with [L27](../L27/states.tsv)
at every beat through 259 or 255 inclusive, the two following states
separately and all six scheduled digests. Compare both stored sources
by source and beat. Recompute the end and individual results from
Sync and verify the lane structure and exact byte hashes for all
four measured streams. Check client and game ends separately. A zero
exit, common score or two matching results on a single reader cannot
establish exchange. Publish only the screened comparison, digests,
counts, flags and functional dependencies. Keep private profiles and
recordings out of the repository. A working mixed local session,
map independence and genuine lobby admission are separate tests.
