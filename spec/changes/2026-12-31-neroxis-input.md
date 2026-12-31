# T525 · Reproduce a paired Neroxis input

Apply the [multiplayer map scope](../GOAL.md#neroxis-maps).
Start with the full case name
`neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz`.
The ordinary local FAF setup already contains this generated case.
Leave its map, cache and generator untouched. Use the existing case
for read-only comparison. Supply no file from it to the new provider.

## Reproduction

1. Pin the independently obtainable MapGenerator 1.23.0 command jar by
   SHA-256 and record Java runtime, architecture, working directory
   isolation, parameters and hashes. Use a clean directory and local
   declared inputs only. Check the runtime without a game installation.
   Do not download dependencies during generation or game startup.
   Use the unmodified command-line generator in a separate process.
2. Parse the canonical name with `--map-name NAME --parse` and check
   its echoed name and parameters. Preserve the decimal seed
   `452609573432825669` as an exact signed 64-bit integer. Compare
   size 704 in generator units, four spawns, two teams, POINT4,
   FRACTAL_PLATEAU terrain, SYRTIS biome, BASIC props,
   ONE_HYDRO_FOUR_MEX resources, reclaim density 0.19685039 and
   resource density 0.7007874. Do not pass these options a second time.
3. Generate by name with `--out-path DIRECTORY` twice into independent
   empty destinations. Keep the full lowercase directory and stem.
   Compare all relative paths, sizes and SHA-256 values in bytewise
   path order. Check the .scmap, save, script, scenario, preview and
   two decal files, including the files outside the main stem. Compare
   each with the peer's existing outputs. Treat any mismatch as an open
   difference until its scope is established. Preserve the results.
4. Initially admit only the specified name, parameters and provider.
   Reject any other name or version, noncanonical spelling, unsafe
   path, malformed or rounded seed, changed file, extra member,
   omission, path collision, link or destination conflict. Never
   substitute an Atlas or historical field. Failed preparation must
   leave an existing destination untouched. Test failures including
   a one-byte change in a same-length input and a missing companion.

## Engine and peer checks

Record the generated scenario path and actual inputs at the engine.
Compare a paired native run under one seed and army setup, pinning
the same engine, profile rules and command stream. Distinguish absent
dependencies, unread structural candidates, unknowns and the first
unequal operation. Record every state, scheduled report, army result
and end beat. Repeat without instrumentation before attributing a
simulation difference. Screen property, collision, resource, water,
path, terrain and prop inputs that could affect this case.

Use the [private paired procedure](2026-12-31-private-mixed.md) with
the generated output in place of the extra original field. The other
seat must use its own ordinary map resolver. Do not transfer a map,
change application files or alter checks on the peer. Play each role
and each untouched recording on the opposite reader. Record the
actual provider, map identity, warnings, faults and mount order.
Separate a controlled local pair from authenticated lobby evidence.
Neither a successful generator run nor agreement on the name alone
qualifies a game. Keep private profiles and raw outputs out of Git.
Record independent provenance, redistribution questions and unresolved
installation or service requirements separately.
