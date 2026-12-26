# Inspecting custom desktop recordings

A [P01](../reference/fixtures/P01/README.md) custom game on Relay Plain
with a player defeat produced a local recording containing a movement
order, one self-destruct request and six moderator messages. The existing
inspector rejected the callback records under its generic profile. The
unaltered native reader consumed the same recording to beat 327 and
matched all seven reports. Distinguish recording inspection, simulation
replay, and a verified outcome.

Add the explicit producer `skirmish` and CLI switch `--skirmish`. It is
mutually exclusive with LAN and peer. Keep the default reader and both
network producers unchanged. Do not enable execution or automatic
playback of files that pass the reader. Use the explicit advance-at-EOF
profile for this native writer. A final advance still cannot establish a
victory.

## Header contract

Require a raw version 3840 recording with the [custom skirmish](2026-12-26-custom-skirmish.md)
roster contract. Require no player cheats, no game mods, one command
source named West with timeout budget −1, a human first army and at least
one AI. The sole source for every army must be 0. The human is named West.
Other names are CPU followed by the one-based StartSpot, as emitted by
the launcher. Verify the static setup fields and faction, AI and team
ranges against the same catalog. Preserve non-contiguous seat indices and
reversed labels. The declared standard first team's army list must use
dense numeric keys 1 through capacity and contain the corresponding set
of distinct ARMY_n labels. Check each occupied StartSpot against that
list. Require the emitted colors, one human, increasing AI seat order,
an opposing seat and no duplicate seat. No external owner fields.

Match the versioned scenario, save and script path against the terrain
stem. Require exactly 33 typed T01 choices plus ScenarioFile and the
version's simulation fixes. Leave the fixed settings at default. This
profile can carry either permitted instant assist value. Do not infer the
installed map hash or unrecorded behavior from these fields.

## Command contract

Only two additional envelopes are recognized, both from source 0.

* ToggleSelfDestruct has only integer owner 1 and Boolean noDelay false,
  with the single entity zero. This covers the first commander's observed
  request only.
* ModeratorEvent has only numeric From 1 and a nonempty string Message
  with no entities. Treat the string as opaque, untrusted text. Never
  execute it, decode it into further commands or count it as a result.

Other commands, unknown data, malformed keys and extra callback fields
retain the underlying reader's limits. Exercise invalid authority,
ambiguous seat labels, conflicting settings, profile mixups and callback
variants with synthetic records. Require the untouched custom desktop
samples to pass without diagnostic mode. Independently compare the
recorded checks to the native replay, retain incomplete and diagnostic
results as such, and disclose any playback that stops before a game end.
