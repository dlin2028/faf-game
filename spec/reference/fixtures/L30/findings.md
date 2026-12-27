# L30 · Two private matches with an original map

**Both local roles finished. The four opposite-writer desktop
playbacks showed both results and a score screen. Desktop
qualification remains open.** One preflight missed a required
rendering check. The [texture failures](textures.tsv) and an
additional receiver warning prevent a fault-free claim.

The x64 participant used sim-32, nine FAF 3840 packages and the
original SCMP_012 directory. The other participant used the
unmodified installed 32-bit FAF 3840 application and original data.
Both ran under the [L27 local controller](../L27/README.md) with
explicit mounts, automatic mode, isolated preferences and loopback
peer addresses. No map or provider was added to the installed client.
This still requires an original field on x64 and bypasses the ordinary
service pairing flow. [S3, S4 and S5](../../../GOAL.md#acceptance-criteria)
remain open.

## Live evidence

Both desktops logged game version 3840 and FAF revision
`d0f37b8a19aa1e6986edbe009a43652a25b37ab6`. Each admitted the
other, launched, received a single delayed self-destruct order
from x64 and reported both results. The [event records](events.tsv)
show the controller observation order, nicknames used only for this
test, redacted endpoints and just the lengths of the stats messages.
Each participant produced the same stats payload within its game.
The installed participant bound the assigned UDP port on all
interfaces. The observed peer addresses were loopback. No service,
relay, ICE exchange or total network isolation was established.

| x64 role | Seed | Order source | Preceding advances | Defeat in reader | Victory in reader | Reader end | Final advances |
| --- | ---: | ---: | ---: | --- | --- | ---: | ---: |
| Host | 52896526 | 0 | 104 | Army 1 at 177 | Army 2 at 229 | 259 | 268 |
| Guest | 161467644 | 1 | 98 | Army 2 at 173 | Army 1 at 225 | 255 | 264 |

Each of the [recording pairs](cases.json) preserved the same
command bytes, six scheduled beats from 0 through 250 and both
sources at each beat. The pairs have different file identities.
Typed comparison found six reordered header tables per game.
All four files have native advance termination. Neither application
reported a live desync. One session exit request closed the installed
window in each game after GameEnded and completed observations.
The x64 test input requested its own exit. Both applications exited
with status zero. A reader beat is an independently observed
playback value. There was no full live desktop state trace.

## Eight headless playbacks

[Each recording](readers.tsv) ran in the x64 reader with the
original profile and with the single-map profile. In each game
all four runs agreed on the complete [state files](states.tsv),
check files, Sync bytes, lane sizes, 5,334 registrations, two results
and end. Across the four file comparisons there were 1,032 live
states including both end beats, 24 scheduled values and eight
later state rows. These are repeated observations of two games.
The files have six reports from each source. Check placement and
coverage are distinct from elapsed simulation time.

The original-data profiles added eleven archives and the original
map and font roots to the retained FAF packages. The single-map
profiles added only the independent content and SCMP_012 at its
map path. Each run opened the original terrain, mapped the save
and script and queried those three files. The scenario descriptor
was present but had no recorded read. The original-data profile
also mapped five mod descriptors. Apart from those, the normalized
positive provider operation multisets agreed within each game.
The single-map readers mapped one generated blueprint twice and
read 21 generated models once each, with the [L29 identities](../L29/generated.tsv).
They had no original archive access. Seven FAF packages supplied
positive reads. Each reader retained seven warnings including a
session initialization fault on GetPreference. One traceback
occurred per read.

`data_sha256` identifies the sorted normalized positive operations
including repetitions after removal of those five metadata mappings.
Use `FAF`, the zero-based package index, operation and member
for a package. Use `item`, operation and relative name for the
replacement layer. For the map use operation and basename. Separate
fields by one space, use lower-case forward-slash paths and end
every row with LF. `map_steps` also counts metadata queries.
The per-run mount and complete trace hashes include private roots.
The 13 other operations per run are for the reader and recording.

## Limits of the desktop result

The [two preflight playbacks](desktop.md) reached the scores.
**The preflight review incorrectly treated that result as
sufficient for live testing.** It missed five fallback requests
in each playback and one failed scorch texture load in the second.
The protocol required investigating missing inputs before launch.
The two live trials proceeded before that investigation. Preserve
these controls and repeat qualification before any follow-up
live trial. An initial memory check also declined a launch, and
a later check declined one cross-playback before process creation.
Fresh attempts waited for memory.

On the live x64 host there were eleven UI lookup failures. Ten
occurred on the live x64 guest. Each was followed by a second
failed lookup using the short load name. Both x64 cross-playbacks
had the same five fallback requests as the preflights. Logs alone
do not show whether substitution succeeded or how these issues
affected the display. The [warning table](warnings.tsv) counts
warning lines separately from these events. Its session column
identifies the source match. For preflight the source is L27.
Role refers to x64 in that source match. Every x64 desktop had
the same preferences option trace and five move warnings. Each
installed desktop had three move warnings. The installed host
also logged one extra type 106 message without a receiver after
launch from the admitted peer's port. The delivery effect remains
unknown.

The four desktop cross-playbacks retained the source hashes,
both participants' recorded result and end messages, score
receipts and normal exits. The installed reader displayed 26 and
25 seconds respectively. Recorded events cannot independently
establish the live game outcome. Independent review of the ten
desktop logs confirmed the reported search path order, commits,
events and scores. It cannot reconstruct every switch, window
visibility or init-file byte from the desktop logs alone.

## Recheck

Run `node --test evidence.test.mjs` here. The [tests](evidence.test.mjs)
reconstruct the published streams, retain the warning deltas and
join the four identities to both profiles. The separate private
review compared raw headers, ordered commands, actual source reports,
direct controller sends, moderator copies, search paths, receipt
hashes and frame-level results. Four negative controls rejected
altered inputs. All 6,481 package inputs and 26 reference identities
passed the postflight check. The project contains no recording, raw
log, original map or original texture from these sessions.
