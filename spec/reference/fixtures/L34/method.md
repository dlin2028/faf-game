# L34. Compare two native adapter recordings

Two [L33](../L33/method.md) local games on Silence Ridge reached
`GameEnded` in both applications. Each writer recorded the FAF 3840
fix list and moderator callbacks. The existing mixed profile rejects
those recordings. Keep that rejection. This protocol tests what the
two **scfa-re** peers did in the private controller case.

## Admission

Use both host directions in the [native launcher profile](../../../changes/2026-12-27-launcher.md).
Retain the first failed desktop start separately. Require the controller
sequence, ordered peer establishment before both launches, assigned
ports observed on loopback, reported engine features, the running
game version and default fixes. Require both result rows, matching
statistics and game end from each controller socket. Distinguish
game end from the later application exits. Pin the four closed raw
recordings before the independent headless playbacks.

Add a separate read-only native adapter producer named `native-peer`
to the [recording inspector](../../../../tools/replay.mjs). Use the
existing raw parser and size limits. Do not change the meaning of
`peer`, `lan`, `local` or `skirmish`. Never infer the producer from
the file. Require the explicit advance-EOF profile for the two local
observations. Keep `playbackAuthorized=false` for all inspection
results. Do not add this mode to public service or mixed-client checks.

* Require a raw unwrapped FAF 3840 recording with the exact five
  default fixes in their observed order. Use the existing network
  scenario, map, cheats, pathing, assistance and mod rules. Match
  the two timeout budgets to the decimal option. Two human armies
  have one source apiece, in order, matching the source names and
  carrying distinct positive canonical decimal owner IDs in the
  ordinary signed 32-bit range. Validate against the actual seats
  separately. Never interpret an owner ID as proof of authentication.
* Apply the exact two-player LAN callback grammar for
  `ToggleSelfDestruct` and `ModeratorEvent`. Require the observed
  sender, owner, delay flag, recipient list and field counts. Text
  in a moderator event remains inert. Report unsupported callbacks
  and ambiguous input explicitly. Preserve the other command,
  authority, range, duplicate and file-boundary checks.
* Keep a diagnostic pass separate. Unsupported input must fail
  the ordinary pass even when differences agree in both recordings.
  Use synthetic inputs to check the valid case and mutations of
  version, fixes, controller identity, seat, timeout, payload,
  callback source, callback shape and closure. Check the same
  positive bytes against the unchanged mixed profile and reject them.

## Pair and playback

Require the two **decoded** headers to agree by typed value,
including seed, map, options, fixes, owners, sources, armies and
empty mod state. Ignore table insertion order only. Record different
physical bytes and the first different offset independently.
Compare all command bytes, including final advance. Expect an
ordinary move from the first seat, a commander self-destruct from
the second seat, a matching moderator event and both sets of
terminal reports. Score absence or extra orders as differences.
Keep delivery positions for every recorded check and source.

Pair each writer with the other relocated desktop installation.
Use the local replay plan with no controller or content substitutions.
Require the observed role, unmodified input, both results, score
interface, game end evidence and process exit. Identify the source
of each result, including any that came only from replayed messages.
Report startup, rendering, script and shutdown issues separately.

For each writer also run the [pinned ordinary headless reader](../../../reproduction/pins.json)
on the other installation's exact mounted input set and empty
profile. Use focus -1, checksum period 50 and the [L30 observations](../L30/findings.md#eight-headless-playbacks).
Check every scheduled digest including zero through the independently
observed terminal beat, two sources per beat, matching delivery and
no extras. Report same-beat positions separately. Check all live
states in order, shared shutdown states, native Sync bytes, lane
sizes, the ordered 5,334 registrations, mount provenance, army
events and game end. Keep both strict process verdicts, diagnostics
and first differences. Recheck the original recording and package
identities after each run.

Compare full live states **only** when separately captured. Neither
a reader's reproduction nor echoed chat or moderator messages supply
a missing live trace. The local case cannot establish service admission,
mixed play, different maps or complete compatibility. Publish only
screened counts, paths to the authored map, codes and digests. Keep
player data, statistics content, raw traffic and game files private.
