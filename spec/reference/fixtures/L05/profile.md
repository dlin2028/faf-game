# Follow-up with a local test profile

The first two playback tests reached splash initialization. The pinned
engine's public command-line handler in `src/moho/app/CScApp.cpp`
uses `/profile name` to select a current profile. Its replay handler
can display an error dialog followed by the splash screen on failure.
These are hypotheses about relevant user actions. The other executable
can behave differently.

Repeat the short SCMP_012 replay with the same input hash, ordinary
`/profile North` argument, isolated preferences and no added content.
Use the same L05 process, launch, network and exit checks. Determine
if the application produces an explicit reply before it reaches the
splash. Observe standard dialog controls belonging to this one test
process only. Classify a replay-related load error, version or missing
content message separately. Retain neither the text nor user
identifiers. Do not accept, dismiss or interact with an unexpected
prompt. Stop for an unexpected dialog. Do not alter installation,
account or security settings.

If an explicit failure is observed, make one control with the same
diagnostic on the original command line without the new profile.
Do not interpret the lack of an observed dialog as success. A valid
test of gameplay still requires the evidence in [L05](README.md).
