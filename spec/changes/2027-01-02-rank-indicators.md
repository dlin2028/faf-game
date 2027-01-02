# T776 · Missing rank indicators on the Player

On [Syrtis Plateau](../reference/fixtures/T525/map.json), the
sim-132 Player reported two messages for one unresolved UI texture
in each T764 combat game. The display requested UEF with the Player
hosting and Cybran with the Player joining. The paired T757 x64
applications provide a second control. A lack of a warning alone
cannot prove a successful read.

## Functional requirement

The reference review identified the common fallback for both
requests. Resolve the active skin first, then the common location.
No skin-specific file was found in the reviewed inputs. Use the
displayed unit's faction. The unit panel can repeat an indicator
up to five times. An XP row can request the same resource even
before a rank increase. Leave displayed rank and actual use of
either control unobserved until checked directly.

Only the following names are in the measured scope. Append them
to `/textures/ui/common/game/veteran-logo_bmp/`.

| Unit faction | File |
| --- | --- |
| UEF | uef-veteran_bmp.dds |
| Cybran | cybran-veteran_bmp.dds |

The inputs resolve to full 16 by 16 pixel 2D DDS textures, DXT5
with a single level. Keep transparent, intermediate and opaque alpha.
Use a top-left origin, no flip, rotation, offset or atlas. The
specification reviewer checked resolution in the read-only texture
providers and the 3840 unit display. The original artwork and
archive bytes are outside the handoff. Other factions have no
observed request in these tests.

## Independent drawing

Use two new indicators. Work on a 16-unit square with a transparent
margin. Center a pale blue octagonal nut on one and a coral lozenge
on the other. Distinguish the shapes in monochrome. Give each a
dark rim and a light four-point central glint. Do not use a faction
emblem. Evaluate a 4 by 4 grid at subpixel centers and store straight
alpha. Use the project's DDS encoder. Keep a table of independent
output hashes and check the decoded shape, coverage and alpha.

For the first implementation generate an isolated texture supplement
for a disposable Player. Reject pre-existing outputs or a conflict
with the registered sim-132 inventory. The only new files in the
mount are these two indicators. No change to older editions, the
ordinary peer, engine, selection rules or simulation. Record any new
mount and its priority explicitly. When testing the two live cases,
require positive resolution to the intended file, no final failed
load, unchanged command requirements, matching native recordings
within each game and clean terminations. Check actual rank display
separately. A failed active skin probe can be ordinary fallback.
Keep desktop diagnostics outside service and simulation claims.

## Natural access check

Use the T764 live Move procedure once per role, selecting the moving
commander by the same ordinary steps. Do not force a texture request.
For this diagnostic only, replace the private x64 application in the
runtime staging step with the T93 observer used in T535, SHA-256
`4c0590a7e34efcbaa350915e6a5b37fcb9b7fe51091d0bc3b7f9be538d4af6ce`.
Keep all 181 other x64 inputs, the x86 application, both map copies,
game revision, private controller and live process checks. Verify
the complete base separately. Mount the two-file directory at root
after the content provider and before preferences, on the Player
desktop only. Pin each output and require that exact mount order.

Use a fresh Player trace. Ignore listing and stat calls as evidence
of success. Require a map, read or open on the physical file in
the supplement for the selected faction. Check for unaccounted
providers and unexpected successful reads. Compare the mount log,
trace and final texture diagnostics. Record wrong paths, absence
and any nonzero exits. An observer run demonstrates access only.
Repeat with the normal Player executable and the same two-file
supplement. Retain the normal results separately. Require T764's
per-game native recording and playback comparisons on the original
reader profiles, without the texture supplement on either reader.
A fresh match can have a different seed or Move timing. Never
attribute a change between games to a texture on that basis.
