# L31 · Desktop playback and an isolated menu on sim-33

Five completed replays reached the expected results with no missing
texture in the main application log. Two were ordinary runs. The
other three used the D08 observer to identify successful reads.
The [method](method.md) required an independent sim-33 installation
and a read-only mount of SCMP_012 for these recordings. Both the
[installation](../../../reproduction/sim-33.md) and the original field
passed their identity checks before and after use.

## Playback

The host recording reported a defeat for army 2 and a victory for
army 1. The guest recording reversed the results. Each main log
matched its corresponding reference sequence of six messages, including
both end events. All five had the same 13 baseline warnings as their
respective controls. Each reported score data, completed the input
sequence and exited zero.

| Attempts | Application | Recording | Fixed images used | Ground mark |
| --- | --- | --- | ---: | --- |
| p02, p03 | Observer | Host | 8 each | 010 |
| p04 | Observer | Guest | 8 | 007 |
| p06 | Ordinary | Host | Unmeasured | Unmeasured |
| p07 | Ordinary | Guest | Unmeasured | Unmeasured |

The [positive operations](images.tsv) show a read of the faction
icon and mappings of seven model images. Two of those images had
already been supplied for existence probes. The other five are the
new detail images. The host selected the new mark. The guest used
an earlier mark and contributes no evidence about 010. All traced
replays opened the selected recording and read three field inputs.
See [L32](../L32/findings.md) for the helper process. Its icon
diagnostics also occurred on the reference and are separate from
the main application's faults.

## Menu without a field

Both attempts used the candidate packages, generated files and
empty private profile. The local controller reached Idle, requested
a lobby and reached Lobby. No peer joined and no match started.
Each log retained nine baseline warnings and a receiver interruption
on shutdown. This leaves live receiver timing open.

The normal p08 menu mapped all eight common corner images and the
map glow. It selected background 02, as did the withheld run.
For p09 the assessor removed only the glow in a new diagnostic
copy, leaving 6,293 files and 2,667,171,765 bytes within the content
directory. The remaining files matched before and after use.

The withheld path lost exactly two successful existence checks
and one mapping. The other successful virtual operations remained
unchanged. A DEBUG lookup failure on the UEF skin was immediately
followed by an INFO failure to load the short map-glow path. Both
occurred after the lobby request and before its connection marker.
The menu still reached Lobby. This distinguishes a real missing
texture from an optional failed probe with a successful fallback.

## Admission history and limits

* p01 stopped early when the launcher classified its own helper
  as another client. The incomplete output remains excluded.
  Later runs checked the helper's parent, program and recording.
  p05 deferred for memory before launch.
* A first p08 comparison duplicated a separator at the profile
  boundary. The corrected reader normalized only that join.
  An independent p09 check first required INFO on both lines.
  Rechecking the same evidence with the exact severity, paths
  and sequence admitted the expected failure pair. The two
  verification passes rejected seven and ten altered cases.
* The [receipts](observations.json) contain one row per completed
  main application. The event digest covers the six result and
  end lines in order with LF terminators. The image table counts
  maps, reads and opens separately from existence checks.
  Run `node --test check.test.mjs` here to compare the recorded
  operations with [D11](../D11/measurements.tsv). The public
  counts cannot establish the text or order of private diagnostics.

These checks leave the live energy alert, original-field independence,
mixed play with this edition and the FAF service unverified.
