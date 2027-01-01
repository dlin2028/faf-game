# T716 · Sustained fire and a mid-reload change

All [ten primary recordings](trials.tsv) matched through beat 360
on installed sim-131. That includes 3,610 states and views, 47,372
ordered entries, 3,636 markers and 80 computed checks. All five
observed cases preserved ordinary behavior. The writers stored
77 checks. The first strict difference was a post-cap view and
entry at 367 on the ordinary sniper recording. Both results were
still open in every case.

## Which weapon actually fired

The [mode samples](stance.tsv) cover every tick from 5 through 358.
All three XSL0305 [mounts](bindings.tsv) were bound, and only
weapon 2 MainGun fired. The normal setting produced nine
SDFSniperShot01 rounds beginning at 39 with 38 ticks between
rounds. Setting the bit at 6 gave three SDFSniperShot02 rounds
at 44, 196 and 348. Switching at 60 gave a normal shot at 39
and sniper shots at 82 and 234. All 15 aimed at coordinates
unique to target slot 4 among the observed points.

DAL0310 fired 16 ADFShieldDisruptor01 shots beginning at 45,
20 ticks apart. The aim position matched slot 2. The target
had no shield, so these trials measure no suppression.
XEB2306 fired 49 TDFHeavyPlasmaGatlingCannon01 rounds at slot 1.
Its bursts started at 59, 155, 251 and 347. Three bursts
contained 15 shots each. The last had four before the cap.
There were 42 distinct XYZ and forward readings for the spinning
barrel at 3 and 48 for the aim point at 6. The projectile exit
at 5 had two. It follows 2 directly.

Each [creation](shots.tsv) joins a [declared path](paths.tsv)
to measured [world transforms](poses.tsv) and the returned
projectile ID. All 80 births matched the muzzle, with zero
immediate velocity and unchanged pre-call and post-call poses.
The [local transforms](parents.tsv) are scaled XYZ and WXYZ.
World poses store body XYZ and WXYZ followed by one XYZ and
forward per slot in path order. Projectile births append XYZ
velocity to XYZ and WXYZ. Hex groups are binary32 words,
most-significant byte first. Full world slot rotations remain
unobserved. The only loaded action was the spotter's group 151.
[Timed samples](samples.tsv) and [health](health.tsv) use script ticks.

## Native report coverage

The [separate repeats](repeats.tsv) matched the original live
streams, script markers, settings and outcomes. Those four fresh
recordings stored all 32 [reports](checks.tsv). The original
normal probe omitted beat 350. The ordinary sniper recording
omitted 300 and 350. The repeats reported those beats after
355, 304 and 351 advances respectively. Keep both sets intact.

Use the [specified inputs](../../../changes/2027-01-01-long-range-direct.md)
with the paired runner. Keep the native files private.

```powershell
node tools/differential/main.mjs plan --family sniperModes --out "$work/modes"
node tools/differential/main.mjs plan --family sniperSwitch --out "$work/change"
node tools/differential/main.mjs plan --family longDirect --out "$work/direct"
node --test tests/long-direct.test.mjs
```
