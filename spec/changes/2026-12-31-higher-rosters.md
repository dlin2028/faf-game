# T602 · Occupied Neroxis game comparisons for nine to sixteen seats

Use the [T599 rosters](../reference/fixtures/T599/setups.tsv),
the [T600 build](2026-12-31-seven-fields-118.md) and two
independent generations per field. Compare as in [T548](2026-12-31-neroxis-eight-games.md).
First use Ten and Sixteen. Use actual 3840 control inputs and the
same pinned headless tools. Keep one untouched native recording
per writer. Run the corresponding reader and the other provider
on both. Record every real exit and any interrupted run separately.
The headless pathway does not exercise the public lobby.

## Limits

Apply 28,000 simulation beats, seed 4165 and the same match
options to both writers. Use up to 3,600 wall seconds per process
on the four new fields for 9 to 16 occupied seats. Count the
requested players before appending nonplayers. Check the registered
map identity and available starts. Keep the earlier 900-second
watchdog on older trials. The extra time allows for the larger
rosters and simultaneous regressions on the same PC. It cannot
extend the simulation, excuse a missing result, change a replay
or convert an incomplete run into a pass. Record the wall budget
in launch and review receipts.

## Checks

Before and after each read verify installation, writer, recording,
map, command and mount identities, including exact spelling.
Require one server source, one army per occupied start in the
prescribed order, then the two actual extras. Validate start
numbers, colours, teams, AI and built counts and all 33 settings.
For each tick compare live state, applicable check, terrain and
path data, ordered synchronization entries, scores and game
result publications in all four reads. Compare stored report
source, lag, beat and payload as well as byte positions. Report
post-game tails, shared script faults and warnings separately.

For blocking props compare type and full placement. A location
may have several props. Preserve ordinal, transform, initial
published reclaim values and entity identity separately. At
Ten ordinals 1869 and 1870 each share an XZ pair with a
nonblocking boulder. Resolve by the publication, mass and the
observed identity sequence or report ambiguity. Never resolve
an ambiguous match by taking the first occurrence.

Exact paired outcomes require all players to have an observed
result at the same tick. Compare the first unequal field, tick
and available inputs in the event of divergence. Check the join
against a swapped field, an invalid final slot, a missing army
and a changed report. Agreement of an original self-read alone
establishes only the reference measurements.

## Compact observations

For each comparison keep one row per scheduled beat. Store the
common 16-byte check as hexadecimal and the number of preceding
advances per writer. Append each equal live state in order as 16 hex
digits, at most 50 per row. The last block stops at game end.
Check all six state and check streams before collapsing them.
Keep post-game states separate. Reject a gap, duplicate, missing
source, misplaced report or invalid state even if totals agree.

Recover command offsets from the native header size, the four-byte
source selection, seven bytes per advance and 23 bytes per prior
report. Compare report placement separately from payload. Rebuild
each command region and verify its own hash. Count excess advances
after the game for each writer separately. Compare all live results
and ordered updates using the timing of the observed read.

Record mount order and identities per provider, all six launch
receipts, and all four actual terrain inputs. Preserve multiple
matches at a blocking location. Compare ordered publications before
collapsing equal samples. Keep path search counts by phase. A phase
with no checked searches supplies no per-query result. Count warnings
and script faults by run even when their sequence agrees.
