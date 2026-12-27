# L43. Compare one trusted recording across two local builds

[Relay Plain](../L41/findings.md) played through the same end on
two releases. An unchanged [Outer Beacon file](../T110/a29.md)
gave different winners. A filename and game version cannot
distinguish these outcomes. Give a player with two installations
one repeatable command to test their own recording before choosing
a build. Never edit a replay, fetch a missing file, start a desktop,
send a lobby message or alter ordinary playback.

## Command and scope

From this checkout, on Windows x64 with Node 24 or later, use

```powershell
node tools/compare-replay.mjs skirmish GAME.scfareplay FIRST SECOND NEW_FOLDER
```

The first argument selects the existing [recording inspector](../../../../docs/reader.md).
Accept exactly `local` for an offline server or local match,
`skirmish`, `lan` or `native-peer`. The remaining arguments are
the closed file, two distinct local installation directories in order
and a fresh output directory. Accept spaces. Give usage on invalid
arguments. Use only a trusted local recording. This command launches
the pinned native headless executable twice. A successful parse
cannot authorize playback of untrusted input. Keep the diagnostic
files and output folder private. The command supplies no network
sandbox. It must work with no original installation.

Use the [pinned reader and Lua sidecar](../../../reproduction/pins.json)
in `.tools-build/src`. Verify lengths and hashes before copying,
again before each launch and after each reading. Use only these
production manifests. The SHA-256 values cover the complete file,
including its final LF. The profiles select launch scripts. Never
execute those scripts to perform the comparison.

| Build | Launcher | Manifest SHA-256 |
| --- | --- | --- |
| sim-32 | Historical | `fba9e657ec7fce9dea6090e2c0d5abfc583d66950f7cc65c2dc1132f5e619c8e` |
| sim-33 | Historical | `a56f195d79239493f98f2236e9361e042ef0113fa59a91908524ecfab7aeb68f` |
| sim-34 | Historical | `b21f2fe8c12d53546b6a5a8f216618597ef0c1bba0d741a352b502eae5cbb78a` |
| sim-32 | Local | `dea6fd767e272f7f65cb24bf8c42b22d7e9b0a4cfa9e8a8a417168e47b66f762` |
| sim-33 | Local | `536160dab74c554ba297f36d914e0db15d901ae7cfbe029cc446ddf74ff265bf` |
| sim-34 | Local | `b1036838e225d6d5c368956e1911e45e4a8a16685f17d6db368839a54b120d97` |
| sim-34 | Native negotiation | `26fd00a99de5f0761ea61b5fb1ee3f777e4636a1019184e6a7d2129ad6c8b791` |

### Admission

* Use the local raw `.scfareplay` file only. Reject network and URL
  paths, redirected inputs, alternate streams, overlapping installations,
  mixed or changed files, an output inside either installation or the
  tool directory and existing output. Never construct a physical path
  from the recording. Require an exact installed scenario on both
  sides by the [scenario contract](../../../reference/assembly.md).
  Derive the terrain, scenario, save and script paths from each
  matched manifest. Bind all four lengths and SHA-256 values to each
  receipt. Check the full inventories before either launch and on
  each side after its reading. Permit only the documented local
  diagnostic log in addition to the manifest.
* Use the strict selected profile with `advance-eof`. Require no issues,
  raw bytes through physical EOF, valid final Advance or EndGame,
  native FAF 3840, no mods, the declared roster, one or two command
  sources and unit advances. Require two to eight armies. No automatic
  retry with another producer, diagnostic header exception or repair.
  Record the whole file, header and command-region lengths and SHA-256,
  seed, field, source and army counts, advances, order count and
  closure kind. Verify the exact original bytes before and after both
  reads. Refuse an altered input even if its header still agrees.
* Use isolated empty directories for each reader's home, local,
  roaming, temporary data, vault, preferences, tool copies, logs
  and outputs. Discard inherited game overrides. Select loopback,
  focus −1, no sound, telemetry, Steam or bug reports. Use only
  the installed init file, original file and normal hooks. Cap each
  process at two hours. Capture stdout, stderr, launch identity,
  exit, elapsed time and any process error. Preserve partial data.
  Report missing technical evidence as such. An exit for a measured
  mismatch still needs its own comparison and the other reading.

## Read the evidence

1. Check the ordered mounts of the nine packages, authored content
   and engine hook. Verify the engine build, FAF version, fixes
   `0x1F`, game revision, all 5,334 ordered registrations and actual
   reads using the [access audit](../../../../tools/access.mjs).
   Count warning categories. Require the native replay summary as in [T33](../T33/stops.md) with the actual
   roster, unique load, summary and verdict, no crash and the observed
   mismatch and desync counts. A stopped game has no verified end.
2. Read consecutive states from beat zero, 16 lowercase hex digits.
   Require 32 hex digits for each check at multiples of 50. Verify
   native counts including the two later states after a natural end.
   Decode each Sync payload with the [T51 framing](../T51/README.md).
   Preserve the desync counts per lane even on an exit of one.
   Check identity of the first positive end marker against stdout.
   Preserve each army result event in wire order with beat, one-based
   army and full result text. Reject duplicate updates to the same
   army in a frame and late changes. Require one final known outcome
   per army at the declared end. Report missing or incomplete end
   evidence separately from a confirmed different outcome. Do not
   mistake recorded echoes for newly computed results.
3. For each command source require exactly one stored report for
   every multiple of 50 through the end inclusive, in rising beat
   order. Check its payload against that reader's computed value.
   Record prior Advances. Separate on-beat positions, valid later
   deliveries in the [native window](../../replay.md#play-and-verify),
   other positions, absent reports, differing payloads and extras
   after the end. Beat zero must precede advancement. Permit on-beat
   positions and delays of 1–127 for coverage. Never claim that a
   decoder applied a report on the basis of its position.
4. Compare each pair of histories at the same beats from zero through
   the earlier first end. Give first and last unequal beat, both
   first differing values, count of unequal rows and unilateral
   lengths for states and checks. Distinguish equal prefixes of
   unequal lengths. Retain the two post-end sections separately,
   including post-end checks. Compare the ordered result events,
   final outcomes and end beats. A first difference does not identify
   a cause. Equal outcome, equal file, equal report coverage and
   equal state history are independent observations.

## Return the verdict

Save a private machine-readable receipt at `comparison.json` and
a concise console summary with both editions, end beats, report
exceptions and first differences. Distinguish all of the following.

* Exit 0 requires two clean, complete native reads, zero desyncs and
  mismatches, complete equal outcomes, the same end, all common and
  post-end samples equal, equal field identities and full report
  coverage for each reading. Label this a local replay match.
* Exit 2 records a measured divergence or report failure. Preserve
  an independently measurable mismatch when a later sample is absent.
  Explain if the outcome itself is unknown.
* Exit 1 covers input or evidence failures and incomplete comparisons
  without a measured discrepancy. Retain both sides when available.
  Never equate two failed reads to a match.

These verdicts cover replayed data on the two installations. No
comparison can prove the historical writer, original live states,
statistical equality, protection against a malicious file, service
admission, or interoperability with any other build or machine.

## Qualification

Use fresh outputs on the named project recordings in order. Check
the published input identities first. Repeat a failed launch only
after recording the failure and specifying the correction.

1. Compare [L41 W32](../L41/writers.tsv) on both local editions
   from that study. Predict a match at 2,383 with 48 reports and the
   loss and win events at 2,301 and 2,353.
2. Compare [L39 a016 host](../L39/pairs.tsv) on those same builds
   using `native-peer`. Predict a match at 311 and all 14 reports.
3. Compare the production [T112 A16](../T112/recordings.tsv)
   recording on historical sim-34 and local sim-34. Predict a match
   at 4,123 with 83 reports.
4. Compare the [T110 recording](../T110/a29-inputs.tsv) on historical
   sim-33 and sim-34. Predict exit 2, first state difference 21,518,
   first check difference 21,550, ends 49,427 and 36,031, and
   different winning armies. Preserve all 290 desync reports
   and the 268 later reports on the shorter side.

Independently reopen the private evidence. Exercise rejection for
changed file, path, map, source, missing command, altered report,
invalid position, mismatched native verdict, corrupt Sync or lane,
dropped result, changed state, unequal lengths and failed reader.
Use a stopped-file control. Include a case with two changed states
but the same scheduled checks. Require honest first differences
and distinct outcomes even when the last row agrees.
