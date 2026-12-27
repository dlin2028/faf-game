# Rebuild sim-38 and check its attachments

**217 of 60,092 live entries differ, down from 1,054 on sim-37.**
The earliest difference moved from beat 5 to beat 12. The new
[weapon and factory frames](../changes/2026-12-27-attachment-frames.md),
[deployment rules](../changes/2026-12-27-docking.md),
[engineer socket](../changes/2026-12-27-engineering-pod.md) and
[relative playback](../changes/2026-12-27-relative-playback.md)
replace eight level-zero models and eight actions. The default edition
remains sim-32. One of the same four short recordings agrees throughout.

## Install

```powershell
.\build.ps1 -Edition sim-38 -LocalLauncher -Output 'out\Anchor Play'
.\build.ps1 -Edition sim-38 -LocalLauncher -Output 'out\Anchor Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-38 'out/Anchor Play/content' --exclude-root field --exclude-root maps
```

Use a new directory for each profile. Omit `-LocalLauncher` for the
historical launcher or use `-NativeLauncher` for private adapter checks.
All three production installations passed build verification with
6,500 files each. Both Windows PowerShell and PowerShell 7 accepted
the native and historical launch plans. No online match was tested.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `fc50dc96d2aaa53d794b0bc8c60685e90bd62764679ae4cca226f7d320ecb989` |
| Local | `74876841d633747d3abb34845adaf9a1d2d8dcc0910cf7864d1bb1df02e468ed` |
| Native | `08ab8257c89a8f02534ed2b25ab557da86463b3880f3a4e03f32a08188c486a4` |
| Independent | `09472b4749d9c3f43ebc9393359dab948b460da6ae87e2c81a140b9d7fd950dc` |

Follow the [sim-36 procedure](sim-36.md#install) with `--edition sim-38`,
the [new forms](../forms/sim-38/changes.jsonl) in the 37-file brief and
the installer tables up to and including [sim-37](sim-37-changes.tsv)
and [sim-38](sim-38-changes.tsv). Two isolated assemblies agreed with
production on all 6,295 generated files (2,667,360,273 bytes).
An initial external check compared the first file list to the old
sim-37 digest and rejected it. The list matched the
[predeclared target](../changes/2026-12-27-relative-playback.md#promotion-targets).
The second assembly and direct file comparison confirmed it.
The independent installation with [191 dependencies](../reference/runtime-inputs.tsv)
verified 6,486 files and failed verification as sim-37 on UAL0401.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) with the historical
installation on the same externally supplied inputs. Use order 1, 1,
2, 4, 3, 3, 4, 2. Require positive reads of the 14 changed files on
final1, one each on final2 and final3, and none on final4. Compare
ordered entries to R through beat 60 and keep later data separate.

| Recording | Live entries | Unequal on sim-37 | Unequal on sim-38 | First beat and entity | Unequal states | Later unequal entries | Extra views per pass |
| --- | ---: | ---: | ---: | --- | ---: | ---: | --- |
| final1 | 15,530 | 895 | 80 | 14 · `00000074` | 40 | 0 | 0, 0 |
| final2 | 15,036 | 56 | 42 | 13 · `50000007` | 42 | 0 | 0, 5 |
| final3 | 17,102 | 103 | 95 | 12 · `50000000` | 49 | 2 | 4, 0 |
| final4 | 12,424 | 0 | 0 | None | 0 | 0 | 0, 0 |

Both passes agreed with the isolated trials on live streams. No
previous match was lost. Extra shutdown views repeated the final view
and entries. The first three cases still differ on computed check 50.
Only the first two have a stored report there. No case reaches a
natural end. Keep all three failures.

### What changed

The first divergence came from moving a parent relative to the wrong
neutral frame during factory activation. Local held tracks leave the
build and rolloff controllers in charge. The two factories and five
dependent entities recovered 351 entries. The ship recovered 148 more
by moving the beam outlets to their real pitch controls and freeing
two supports needed for projectile launch. The same neutral frame
calculation recovered 14 stationary updates on UAL0401 and eight on
URL0402. No other entity changed in these tests.

Keeping those inputs fixed, the two platform openings and drone model
restored all 186 platform and pod entries. The satellite and lift
restored 92, then the rounded playback interval restored the eight
remaining differences at beats 42–43 and 46–47. The first engineer
model trial restored 16 but broke 68 previously matching entries.
Rebasing the independent torso motion on its new origin restored 30
relative to the version without the engineer changes and lost none.

All remaining live differences occur during movement. The pod and its
dependent object (`00000074`, `00000075`) differ at 14–53. UAL0401's
beam differs at 13–54. On final3 the commander beam differs at 12–58
and the central weapon (`5000000e`) at 13–60 and two later beats.
The model-only fixes do not establish the exact gait. The comparison
uses the unchanged simulation and native state checks.

## Visual scope

The model drawings and vertex assignments stay fixed. XEA0002 shell
controls 3–6 and the two repair-platform door pairs have no weighted
vertices or descendants. Their tracks run but do not move visible
panels. Showing those movements needs a separately specified drawing
change and new file checksums.

## Active fire

The [ship](sim-35.md#live-firing) has four beam outlets and distinct
projectile controls. All 48 measured [T83 placements](../reference/fixtures/T83/flight-observations.tsv)
match in XYZ and WXYZ including the west heading. The [gap report](../inventory/attachments.md)
now shows 176 missing name pairs. Five verified ship bindings closed
and all 20 names absent from the reference remain absent.

An independent reviewer replayed the same active recording through
the pinned reader. The two readers used sim-35 with a single private
model substitution. One used the generated ship and the other the
[T01](../reference/fixtures/T01/pins.tsv) reference selected by T06.
All five output streams were byte-identical including shutdown.
Through beat 220 this covers 221 states, 221 views, 3,027 entries and
five computed checks. All 2,671 observations matched. The complete
sim-38 installation reproduced those live results without substitution.

Each beam was enabled in 33 samples. Every measured beam position
matched its outlet. The original aft directions also scored below
0.99 against the target-center vector. A separate observation of eight
torpedoes on the generated ship placed each nearest to the expected
port, in order 10, 8, 9, 7 twice. The first observed distances were
under 0.086 world units and the next nearest port exceeded 0.81.
The initial numeric probe rounded the projectile ID to a different
entity and was rejected. Decimal IDs recovered the distinct projectiles
without changing live state. These distances corroborate the rack
order. They do not observe the firing call itself.

Both sides recorded 140 hits and a loss of 14,260 health. Seven
warnings remained, including the startup preference warning. The
unknown projectile selector warning disappeared. This capped water
test checks one model on a controlled field. It establishes neither
a whole reference installation match nor lobby compatibility.
