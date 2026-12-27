# L35. Start local skirmishes without the online front end

The first two isolated desktop skirmish attempts loaded the built-in
launcher on its online page before the game. The guard observed
an unexpected TCP endpoint and requested closure. The second
attempt recorded an established connection outside the expected
IPv4 loopback pair. No destination or payload was retained. The
log reported telemetry off and automatic sign-in disabled.
Neither attempt is evidence of an offline session.

## Diagnostic and stop rule

Use only the packaged desktop engine, private profiles and authored
fields. Keep the [L33](../L33/method.md) switches and add
`/nolauncher` to the ordinary local start. In this engine revision
the [front-end hook](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/data/scfa/lua/ui/menus/main.lua#L16-L24)
selects the menu and the [switch](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/data/scfa/modules/lua/ui/launcher/launcher.lua#L68-L78)
disables the launcher. This is a menu choice. It provides no
network sandbox or service admission.

Use Relay Plain, seed 10393, one local UEF seat on team 2 and
an easy Cybran opponent on team 3. Preserve the actual ordered
startup plan, editor-free AI start, local controls and saved replay.
Monitor only the owned child. On an unexpected active TCP connection
or UDP bind stop the trial, keep the log and investigate the source.
Do not contact a service to test offline behavior. Never alter system
network configuration, sign in or change the user's client.
Check the application exit and the original desktop settings.
No sampled connection is weaker evidence than a network isolation test.

Require no launcher page, an actual AI brain, simulated time,
no extra mounts, no original data, the exact game revision, the
default fixes, private profile and vault, an ordinary command,
a recording and a clean exit. Use a separate native reader to
inspect results, checks and replay errors. Preserve the warnings.
Check direct match and replay separately before recommending the
package. A startup test makes no claim about full-game outcomes.

## Installed local profile

If the diagnostic succeeds, implement a local launcher selection
alongside the [two earlier profiles](../../../changes/2026-12-27-launcher.md).
Keep all previously published package identities reproducible.

* Expose `-LocalLauncher` in `build.ps1` for build and verify. Accept
  `--local-launcher` in the same place as `--native-launcher`
  in `tools/package.mjs`. Allow any validated edition and the
  unchanged default sim-32. Use one explicit selection. Reject
  repeats, mixtures, misplaced switches and mismatched manifests.
  Do not infer the profile from the installation.
* Add `/nolauncher` once to the fixed desktop switches of both
  `Play.ps1` and `Play.cmd`. Keep all local plan arguments, saved
  recording locations, its build receipt where present, startup
  flags, installer pins, LAN and adapter options unchanged. Leave
  native negotiation in its distinct opt-in profile. Neither a
  renderer nor a path selection can grant network isolation.
* Under each newly created session give the child a dedicated
  profile directory with existing `AppData/Local` and
  `AppData/Roaming` children, a temp directory, vault and cache.
  Set HOME, USERPROFILE, LOCALAPPDATA, APPDATA, TEMP and TMP only
  in the launched environment. Preserve the native launcher’s
  removal of inherited engine variables and the explicit vault
  and binding rules. Do not write credentials or persistent settings.
  Test path expansion on Windows with spaces.
* Maintain one source for each launcher. Require deterministic LF
  bytes and two exact changed file entries in the manifest.
  No simulation, data, engine, map selection, recording UI or
  scenario file may change. Compute a prediction from previously
  verified entries and independently compare all bytes before use.
* Rebuild and verify at a new path. Check negative cross-profile
  selection and both Windows PowerShell 5.1 and PowerShell 7.
  Test the packaged scripts with bounded controls, check desktop
  and reader results separately, and recheck all files after play.
  Preserve the default and historical installs.
