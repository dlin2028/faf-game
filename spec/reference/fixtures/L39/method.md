# L39. Compare both native recordings offline

The [mixed-client checker](../L27/compare.md) describes a different
two-player setup. Add a separate check for the private
[automatic](../L33/method.md) and [custom](../L36/method.md)
controls. A user with both raw recordings and an independently
observed game end should be able to verify the typed agreement,
orders and report schedule without exposing player data or
starting either recording.

## Inputs and authority

Add `compareNativeControl(host, guest, mode, end)` to
`tools/native-control.mjs` with two byte arrays, mode
`automatic` or `custom`, and a positive safe integer
terminal **beat** from the native Sync result. Expose the same
comparison as `node tools/native-control.mjs MODE HOST GUEST END_BEAT`.
Use the two local bounded file reads in [the inspector](../../../../tools/replay.mjs).
Require exactly four arguments, canonical positive decimal end
and one selected mode. Reject malformed input with an error
status and a short category. Never print an input path, player,
owner ID, moderator message, raw setup, exception stack or payload.
Do not execute messages, alter recordings or spawn a playback.

Apply [L34](../L34/method.md) to each recording with the ordinary
`native-peer` profile and Advance EOF. Require raw 3840,
two sources, no cheats or active mods, a final unit Advance and no
other closure. Keep all other profiles unchanged. Require matching
decoded headers including the original key types and fixed offsets.
Permit table order differences as in [the existing comparison](../../../../tools/replay/compare.mjs).
Require all command bytes to match through the last byte. Report
header byte differences and the first unequal offset separately.
A claimed writer role or two distinct paths never proves different
authors. Accept an exact repeat as such and label it.

Use only the authored Silence Ridge field, version folder
`silence_ridge.v0001` and its exact scenario path. Require
demoralization, locked teams, timeouts string 3, prebuilt Off,
cheats string false and the five default fixes in order. Require
two humans with exclusive source and matching name, army label and
slot in start order. Check each named commander against its own
source. Use these additional observations.

| Mode | Teams | Factions | Ready | Share | Unit cap string |
| --- | --- | --- | --- | --- | --- |
| automatic | 2,3 | 1,3 | Absent for both | FullShare | 1500 |
| custom | 1,1 | 1,1 | Boolean true for both | ShareUntilDeath | 1000 |

## Ordered records

* At zero require the source, checksum, Resume and CustomName for
  source 0, then the same four for source 1, then Advance.
  CustomName uses the commander entity `source × 1048576`
  and that source's name. No later Resume or ProcessInfoPair.
* For every advance require the ordered source selections 0 then 1
  exactly once each and a delta of one. Reject inactive sources
  or any outside this order. Require the number of advances to
  fall in [end, end + 98].
* Require one source-zero IssueCommand for Move, its commander alone,
  a finite location, empty blueprint and cells, clear queue, command
  ID zero and index −1. Require one source-one commander request for
  delayed self-destruction. Both occur after startup and by end.
  Keep each order's position. Do not assume which comes first.
* Require 11 inert moderator envelopes with source totals 5 and 6.
  Count and check sender and list structure only. Message text
  supplies no authority or independent game result. No other callback
  or command kind is admitted in this control.
* Require one actual report for each source at each multiple of
  50 from zero through end. Require matching values per beat,
  strictly increasing beat order per source, delay 0 through 127
  prior Advances beyond the referenced beat and no extra reports.
  Preserve both positions. Distinguish reports at their own beat
  from later ones. Check any computed digest trace separately.

## Safe output and verification

On success emit a single JSON object containing version, mode,
seed, end, advances, record count, the two sizes, file and header
SHA-256 identities, byte difference count, first offset or null,
reordered table count, whether the inputs are byte identical,
command length and SHA-256, two order positions and for every
check the beat, digest and two prior-advance counts in source order.
Keep `playbackAuthorized` false. No passive comparison can
verify a terminal beat, independent authorship, every live state,
execution of an order, or service and peer eligibility.

Test both modes, reordered and equal headers, key and value types,
source order, order authority and payload, corrupted end and final
advance, callback and report counts, changed bytes, equal but
invalid files, delivery endpoints, privacy and extra CLI input.
Retain the ordinary and mixed readers' existing rejections.
Check both class directions on closed [L34](../L34/method.md),
[L36](../L36/method.md) and [L37](../L37/method.md) pairs against
a separate raw decoder, including all stored positions. Publish
only screened counts and digests.
