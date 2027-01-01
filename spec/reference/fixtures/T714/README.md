# T714 · The scout's first shot

All [eight recordings](trials.tsv) agreed through beat 200 on
installed sim-131 and all four probes preserved the ordinary behavior.
That covers 1,608 states and views, 40 computed and stored checks,
19,544 ordered entries and 6,086 markers. Both results were still
open at the cap. All strict reads differed later. The earliest
reference versus installed reader difference was a view and an
entry at 213 in the hide probe.

| Branch | First request to disable | Next enable request | First attack state | First launch | Births | Health at 198 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| visible | none | — | 37 | 39 | 54 | 2,992 |
| hide | 21 | 39 | 37 | 43 | 52 | 2,996 |
| reveal | 21 | 32 | 37 | 39 | 54 | 2,992 |
| move | 21 | 35 | 53 | 46 | 51 | 3,004 |

The [bit and intel samples](sight.tsv) show the timing within the
script tick. All three clear orders at 6 reduced vision and radar
from 24 and 40 to 19 and 32 at sample 22. Cloak and radar stealth
first appeared at 32 in hide and move. Revealing explicitly at 32
restored both radii before that sample. Hide first showed motion
and full radii at 40, move at 36. The [135 requests](gates.tsv)
include repeated enable calls. No direct enabled-state getter was
available. The [health samples](health.tsv) alone cannot count shots.

All [211 launches](shots.tsv) used [LaserTurret](paths.tsv), requested
Turret_Muzzle and produced a projectile at slot 8 with zero immediate
velocity. The [poses](poses.tsv) agreed before and after each call.
The first three moving launches at 46, 49 and 52 preceded the first
observed attack state and aimed at coordinates unique to target
slot 21. The other 48 moving launches matched slot 19. All 160
launches in the other branches matched slot 18. Coincidence among
the watched points does not identify an internal selector.

The [parent ledger](parents.tsv) records scaled local XYZ and WXYZ,
with declared action groups. [Samples](samples.tsv) and launches
index exact world body XYZ and WXYZ and slot XYZ and forward in
ascending path order. Hex words are binary32 in most-significant
byte order. A birth appends initial XYZ velocity to XYZ and WXYZ.
Only hide and move read walk group 410. Slots 1, 4 and 8 have
moving channels in that group. Full slot rotations, phase and
individual controller contributions remain open. This is a local
[scripted comparison](../../../changes/2027-01-01-scout-cloak.md)
with pinned original inputs kept on the reference side.

```powershell
node tools/differential/main.mjs plan --family scoutCloak --out "$work/hold"
node tools/differential/main.mjs plan --family scoutReveal --out "$work/change"
node --test tests/scout-cloak.test.mjs
```
