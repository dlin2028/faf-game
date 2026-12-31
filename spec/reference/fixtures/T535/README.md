# T535 · Neroxis Host

The [T533 host](../T533/README.md) attempted to load menu choice
01 before the match. The [installation](../../../changes/2026-12-31-neroxis-host.md)
adds [Cloud Steps](../../../changes/2026-12-31-host-paint.md), one
independently drawn 1024 × 768 image, to the shared UI directory.
Keep the short and UEF paths absent. The original automatic
selection and fallback rules still apply.

## Install

Use a verified [T529 Player](../T529/README.md) and a new output
directory. The installer rechecks both profiles and the field.

```powershell
$kit = '.\out\Neroxis Host'
node tools/neroxis-player.mjs install-host $kit '.\out\Neroxis Player'
node tools/neroxis-player.mjs verify-host $kit
& "$kit\Play.ps1" -Check
& "$kit\Play.ps1" -Replay $GuestRecording -ShowPlan
```

All 6,623 prior entries retained their exact bytes. The additional
786,560 bytes bring the total to 3,530,048,041. The manifest
SHA-256 is `1a8bdb90eff79c46720794c6491de7bd649ed0bdf2dd76eec65ca8f5315f1e34`.
The four-seat Syrtis Plateau skirmish and both T533 native recording
paths passed launcher planning.

## Directed observation

The [observer](diagnostic.json) read the unchanged guest recording.
Both seats reported defeat for army 1, victory for army 2 and game
end before the score screen. After score, request UEF choice 01
using the [T522 diagnostic method](../T522/README.md). Both the
short and faction-specific lookups failed as required. The resolver
selected the shared path. The trace shows two status checks and one
map from content mount 10. There were no texture failures, desync
reports or unexpected positive file reads.

The observer recorded seven ordinary warnings and two circular
layout warnings during the directed probe. The protected inputs
and all 6,624 files were unchanged at exit. The observer closed
normally. This verifies resolution and file access only. Automatic
choice, final rendering, live peer behavior on this profile and
service admission remain open.
