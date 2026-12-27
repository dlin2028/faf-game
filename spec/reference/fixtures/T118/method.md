# T118. Verify every occupied seat across all roster sizes

Does the [standalone sim-34 installation](../../../forms/sim-34/edition.json)
load the requested FAF 3840 setup, record it and reproduce the first
84 states on each authored Atlas field? Exercise all 48 AI and faction
pairs at each seat of **each roster size** on each map. Exercise every
typed setting value with each multiplayer roster size on each field,
and every pair of values from different keys somewhere in the suite.

This is a new series on sim-34. Preserve all earlier [single-setting
trials](../T66/README.md) and private sim-29 attempts. Never use those
attempts to fill an untested case here. This plan does not require
an original installation. Use only the [approved inputs](../../../FAF3840.md#system-boundary)
and the [three pinned trial files](../../../reproduction/pins.json).

## Make the schedule

Use [Atlas catalog](../../../atlas/catalog.tsv) order A01 through A54.
Number fields `u` from 0 to 53. Within each field, take player
counts `n` in descending order from the declared capacity through 2.
Each field and count is a block. Number those blocks `q` from zero
without gaps. Each block has 59 rows `r` from 0 through 58.
After the last block append one sandbox block per field, in the same
field order. Give those blocks ordinals 223 through 276, one occupied
seat and 48 rows numbered 0 through 47.

For each row use label `start-<case>-n-rr` with the literal catalog key,
one decimal player count and the two-digit zero-padded row.
The first case is `start-A01-8-00`, the last `start-A54-1-47`.
Use seed 9821, speed 10, ordinary lead, reader focus −1 and a cap
of 83 for every case. Follow [the match contract](../../../../tools/match.mjs).
Occupy the first n positions of the declared army order. Name the
players Test1 through Testn. Army number, start, color and army color
use the one-based seat. On A51 the first army name is ARMY_8.

For zero-based seat `j` and [AI in settings order](../T01/settings.json)
choose the following values. Use the integer remainder and floor.

| Choice | Value |
| --- | --- |
| Team | `2 + j mod 2` |
| AI index starting at 0 | `(r + 6u + j) mod 12` |
| Faction | `1 + ((r + floor(r/12) + j) mod 4)` |

For the solo cases use the existing one-player sandbox entry point.
Use `Victory=sandbox` with all other settings at their typed defaults.
Keep the two-player minimum for ordinary matches. For multiplayer
use all 33 settings in file order, retaining exact types.
For one-based key number `m` with `d` choices, use this zero-based index.

```
x = q mod 59
b = floor(q / 59)
index = ((r + m*x + b*m*m) mod 59) mod d
```

## Predicted coverage

At a fixed seat, writing `r = a + 12c` for the first 48 rows gives
each AI once per c and all four factions per AI. For a multiplayer
block each key takes every residue once. The largest domain has 55
values. The first 59 blocks cover every pair of residues at every pair
of different keys. Subtracting the two equations gives x uniquely
because 59 is prime and the slopes differ. Substitution gives r.
Reducing to each typed domain preserves coverage. The later blocks
and repeated residues do not increase the number of distinct pairs.

| Population | Multiplayer | Solo | Total |
| --- | ---: | ---: | ---: |
| Field and count blocks | 223 | 54 | 277 |
| Field, count and occupied seat | 911 | 54 | 965 |
| Same three dimensions with AI and faction | 43,728 | 2,592 | 46,320 |
| Cases | 13,157 | 2,592 | 15,749 |
| Occupied seats with repetitions | 53,749 | 2,592 | 56,341 |
| Live states | 1,105,188 | 217,728 | 1,322,916 |
| Scheduled checks | 26,314 | 5,184 | 31,498 |

Enumerate the multiplayer cases separately for 33 keys, 241 choices,
528 pairs of keys, 25,534 typed value pairs including 3,025 multiplier
pairs and 53,743 distinct field/count/choice tuples. These dimensions
overlap. Report the requested population and, independently, the
population supported by verified passes. Never count one setting's
domain as observations of another. A gap must identify the affected
label, tuple or both. Do not infer arbitrary combinations of three
settings, all seat arrangements, all human orders or tactical behavior
from this schedule.
## Freeze and run

Use the new entry point from the project root on Windows with Node 24.

```powershell
node tools/starts.mjs --plan
node tools/starts.mjs out/sim-34 NEW_DIRECTORY pilot
node tools/starts.mjs out/sim-34 NEW_DIRECTORY 01
```

The plan command does not start an engine. Publish and verify the
ordered plan before the first trial. Hash the compact UTF-8 JSON list
of `[label, map case, seat count, limit, match SHA-256]` per row,
without a final newline. Check the plan independently from the typed
choices, catalog and match encoding. Pin the manifest, FAF 3840
packages, executable and sidecar identities. Verify negative controls
for an unknown group or edition, changed order, duplicate case,
changed match, altered type, wrong roster, incomplete observation and
false success before the pilot.

Use exactly one selector following the installation and fresh output
directory. Reject a missing argument, extra options and coercion of
a group name. For `pilot` use these eight cases in order.

```
start-A01-8-00
start-A01-8-01
start-A01-7-00
start-A01-7-01
start-A12-2-58
start-A51-8-58
start-A51-3-28
start-A51-1-47
```

These exercise the four diagnostic flag combinations, a two-seat
field, a reversed order, a partial roster and a solo sandbox.
Require a validated launch pathway before the full series. Preserve
a failed pilot. Separate a problem with the harness or its inputs
from a genuine game failure. Never relax a criterion to admit a row.

Use independent groups `01` through `16`. Each contains the blocks
with `1 + (q mod 16)` equal to the group number, in schedule order.
Keep solo and multiplayer in separate totals. Require both types
in every group. Allow two workers per group, with at most two groups
active at once. Use isolated tool directories and one child at a
time per worker. Use exclusive files. Verify whole installations
before and after each group. Never splice cases from different
groups, from a pilot or from a repeated attempt. A broken group
requires an entirely new directory and a separate result. Keep
all previous attempts. If changing the harness, identify the
inputs and repeat the pilot as needed.

## Admission and reporting

Use the [existing matrix evidence](../T66/README.md#acceptance).
Retain the [three exact header diagnostics](../T66/header.md),
including the flag combinations where both features are active.
Preserve each ordinary parser rejection independently. Refuse
unrelated issues, unrecognized commands and any wrong setup,
profile, replay source, authority or simulation fix list. This
study changes no client rule or service option.

1. Verify local input paths, immutable dependencies and ordered
   mounts. Use the private server and reader directories and
   process receipts of the [Atlas runner](../../../../tools/atlas-trials.mjs).
   Save the requested plan, hash of the setup and closed recording
   before playback. Check these files again after reading. Record
   status, flags, diagnostics and time for both processes.
2. Require setup at the actual declared seats, creation order,
   AI personalities, requested factions and typed settings.
   Check the chosen archetypes on both sides, including random
   selections. Require 5,334 ordered registrations and positive
   reads of the selected field and assigned commander models.
3. Require a server stop at 83 without terminal results and a
   matching reader. Verify source zero, a single selection,
   consecutive unit advances, delivery of exactly two reports
   (0 before advancing and 50, lag 0 to 127), and the full ordered
   traces and digest payloads, including the last live state.
   Preserve shutdown rows separately. Never infer a missing report
   from a matching check. Keep strict failures and any missing
   observations visible even if a second attempt succeeds.
4. Reopen the closed evidence with a separate checker. Account for
   every scheduled row, group identity, actual seat, warning class,
   recording digest, result and terminal condition. Distinguish
   game, capture, script, setup, resource and measurement failures.
   Recompute the coverage on admitted cases only. Compare measured
   failure clusters to independent controls before attributing them
   to a setting. A complete pass requires all 15,749 verified cases.
5. Keep paths, logs, profiles, game files and raw captures private.
   Publish counts, missing coverage, sample identities and a
   reproducible comparison. Record elapsed time and concurrency.
   No extrapolation from startup to a finished game, original maps,
   mixed clients, the lobby, or agreement for every command.
