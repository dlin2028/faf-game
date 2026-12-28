# T221 • Structure upgrades

Use the T113 case 40 field with seed 9821, view side 0 and
focus −1. Hold commander fire. After five ticks place the units
at height 16 with identity orientation. Use a generator UEB1301
at (87,55) and an extractor UEB1303 at (87,73) on the upgrading
side. Issue the upgrade 40 ticks after placement. Leave build
rates, shields, assistance and resources to the simulation.

For XEB0104, place the station for army 1 at (112,64).
Upgrade to XEB0204. For a shield, place the source at (112,96)
for army 2. Give army 1 a held UAB2301 gun at (112,64) and a
held UEL0105 at (104,92). Release the gun and attack the source
at the specified time. The early attack starts three ticks after
placement. Later attacks use absolute script ticks. For later
attacks add a second generator and extractor at x = 76, keeping
the first pair's z coordinates. The early attack interrupts the
upgrade. Stop after the indicated beat in each case.

| Source | Successor | Attack | Stop | First unequal state on sim-79 | Unequal states | Failed checks |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [XEB0104](admission-xeb0104.tsv) | XEB0204 | None | 1,220 | 45 | 492 | 10 |
| [URB4202](admission-urb4202.tsv) | URB4204 | Early | 520 | 11 | 230 | 6 |
| [URB4202](admission-urb4202late.tsv) | URB4204 | 310 | 520 | 324 | 34 | 2 |
| [URB4204](admission-urb4204.tsv) | URB4205 | 935 | 1,170 | 949 | 36 | 1 |
| [URB4205](admission-urb4205.tsv) | URB4206 | 1,085 | 1,320 | 1,099 | 64 | 2 |
| [URB4206](admission-urb4206.tsv) | URB4207 | 1,285 | 1,520 | 1,299 | 28 | 1 |

The private reference pairs agreed on commands, registration,
live states, scheduled checks, views and ordered entries. The
[reads](access.tsv) and [headers](animation-timing.tsv) add five
distinct actions. Two probes on the same inputs left ordinary
output unchanged. The controller model reproduced 664 pod
socket and 4,667 shield position and forward observations. All
1,145 gun target reads agree including two that still use the
outgoing shield. Roll and quaternion sign were calculated
offline. The live probes measured the rotated positive Z axis.

[Probes](probes.tsv) retain 47 samples. Times are seconds, spin
is radians, and a dash indicates no applied contribution or no
reading for that field. At the successor station's first poll
the opening clock shows zero before its first contribution.
The older station restarting at zero retains its opening.
Vectors are binary32 hexadecimal words in XYZ order. Compare
the full [upgrade rules](../../../changes/2026-12-28-structure-upgrades.md)
using `node --test tests/structure-upgrades.test.mjs`. The
recordings and diagnostic hooks remain outside the package.
