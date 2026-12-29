# T422 · Loaded land units lost over water

The [T415 S51 observations](../reference/fixtures/T415/S51-14727-controls.tsv) join
UEL0303 death group 162 at beat 14727 and a second unit using
group 163 at 14728 to the held fold group 164. Test these actions
independently. Reuse the [drop test](2026-12-29-arms-sink-tests.md)
on the flat field, seed 9821. Keep the measured interventions and
the unmodified recording distinct from the generated tests.

The [T306 capacity rows](../reference/fixtures/T306/transport.tsv)
place UEL0303 in class 3. URA0104 declares two large seats among
ten slots. The earlier arrival observations
confirm UEL0303 on Attachpoint_Lrg_01 at 40. Require actual
attachment, membership of the same unit in the live cargo table
at move and kill, and a positive surface to terrain height difference.
Only a detached passenger with a later removal or an actual sinking
callback establishes a loss. A failed order remains visible.

## Cases

Use `cargoPilot` for two ordinary and observation pairs. At 5 spawn
one URA0104 at (112,25,108) in Air and one UEL0303 at (112,16,112)
on Land. Use identity orientations and hold fire. At 10 order the
rider to load. At 100 send the carrier to (112,12,204). At 250
kill the carrier and let the normal rules handle the passenger.
Compare through beat 500 and close script observations at 499.
Never set the passenger's health, attach it manually or select a
death action directly.

Keep the first trial unchanged. In the second create and kill
one army 1 UEL0101 scout at script tick 6 at (96,16,64) to vary
earlier random consumption while preserving both vehicle IDs.
When another selection remains open, extend by one scout per
pair up to eight. The nth scout has X = 80 + 16n. Keep the engine
seed and the rest of the schedule fixed. Stop on evidence of
both selections. Counts are a trial-specific search bound.

## Observations

Both arms report the actual rider parent, attached flag, layer,
cargo identity, health and completion just before move and kill.
Probe arms sample the rider each script tick from 5 until removal
before any same-tick command. Record body XYZ and signed WXYZ from
Lua XYZW, parent, layer and attachment. Read time in seconds,
signed playback rate and duration in seconds for DeathAnimManip
and TransAnimation separately. Record three dashes when a controller
is unavailable. Sample separate world XYZ and forward
for numeric path 0, 1, 4, 10, 14. This covers the full leg chain
of the [group 163](../reference/fixtures/T415/uel0303-163-leg-inputs.tsv)
and [group 164](../reference/fixtures/T415/uel0303-164-leg-inputs.tsv)
measurements with scale word `3f333333`. Preserve the exact signed
[162 root](../reference/fixtures/T415/uel0303-162-death-values.tsv)
and [163 root](../reference/fixtures/T415/uel0303-163-death-values.tsv)
recipes. The prior phase-zero fold at negative rate applies to S51
only until measured in the new trial.

The one-scout ordinary arm still has a rider handle at 499.
Keep the terminal observation independent of action isolation.
A neutral pair with positive membership and detach in both arms
and StartSinking on both probes establishes sinking, even when
the ordinary arm has no stage hooks. Record removal only if all
four runs observe it. Require the held fold to overlap an actual
death clock before reporting it on the death path.

For comparison, [S51 at 14749](../reference/fixtures/T415/S51-14749-water.tsv)
uses slot 14 on entity 0000008f with 163 over 164. Reference Y
15.365837097167969 is above surface 15 and the candidate Y
14.913956642150879 is shallow. The earlier run observed respective
wait words 3f6dc37e and 3f663d00 and cursors 79 and 76. In T422
the measured surface is 12. Keep new sampled heights, helper
ordinals and spacing between requests distinct from those waits.

Keep periodic samples distinct from actual numeric position
requests. For each such request preserve tick, selector, serial,
body, clock, measured parent points and the random draw ordinal.
For a paired random choice and offset, compare measured point Y
to the surface. Equality is submerged. Preserve effect stages,
offsets, helper draws and projectile births in order. Treat a
side inferred from height separately from a directly witnessed
effect or timer. Do not attribute an unrelated utility draw to
the passenger. Keep internal masks, controlled local WXYZ and
any missing clocks open.

Require exact path reads on both providers and both arms before
counting a death action, then check the observed duration against
the [V2 action table](../v2/attachments/actions.tsv). Separate
selection, pose, read, effect, probe neutrality, deterministic
states, scheduled reports and ordered markers. Test missing cargo,
wrong seat, accidental credit for a periodic diagnostic point,
a changed signed component and an unavailable action.

## Second window

Join the screened T411 and T414 positive reader paths to Land
actors with T306 class 1–3, mobile motion and declared V2 death
actions. Count a positive path as a prioritization lead. The
sim-96 action audit finds unequal channels on 27 variants in
this set. T411 reads 407 and 408 on XSL0101 96 times in all and
411–413 on XSL0104 38 times. Next include DEL0204 group 9 and
UAL0303 groups 86 and 87, each actor with six T411 reads. The
two latter cases exercise classes 2 and 3 alongside class 1.

Use `cargoLand` with no scouts first, then target only missing
variants. Follow the complete V2 parent chains to XSL0101
Turret_Muzzle 8 through slot 4, XSL0104 Leg_Foot_01 18 through
1, 6, 11, DEL0204 right and left leg 12 and 17 through 9 and
14, and UAL0303 numeric slot 11 through 2 and 7. Sample shared
parents only once. Keep each path separate when reporting a
failure. The prior air-transport rows put XSL0101 and XSL0104
on Right_Attachpoint05 and UAL0303 on Attachpoint_Lrg_01.
Record the actual seat in both arms even without an arrival
control. Do not count a different or inconsistent seat as a
repeat of a known selection. Preserve earlier T370 DEL0204.

The first window reached group 162 on scout 3 after three
selections of 163. Stop there. The second window reached
408, 413, 9 and 87 respectively. Use exactly one earlier
scout in `cargoLandScout` for XSL0101, XSL0104 and UAL0303 to
exercise open variants. DEL0204 already reached the one
structurally unequal action and needs no repeat here.
The repeats reached new selectors but again selected 408, 413
and 87. Groups 407, 411, 412 and 86 remain unobserved in T422.

## UEL0303 path correction

All four positive trials share a carrier attachment at 41,
verified parent and cargo at 100 and 250, then release at 250.
The measured surface is 12 and the bed is 4. The fold is
already active at 37, before the seat callback. At 256 it is
held at zero with rate −1. Load and hold the fold independently
of the death action. Preserve signed rest, then fold 164, then
the selected death action in each local frame with the measured
scale and parent. Compose from body outward. The controller
order at the held pose fits all 920 and 1,170 measured XYZ and
forward points during death in the first two trials. Earlier
walk and fold transitions leave 40 points per probe unresolved
by this two-controller calculation. Use the observed values to
check those frames separately. The first installed sim-96
difference there is slot 1 forward X at 37. The first live
difference on both pilot pairs occurs at 272.

The S51 intervention restores the first two pilot pairs and
two-scout live states plus every scheduled control. These
remaining side paths are direct numeric position requests,
independent of periodic samples.

| Earlier scouts | Death | Script tick and selector | Parent path | First unequal slot after S51 intervention |
| --- | --- | --- | --- | --- |
| 0 | 163 | 294 → 18 | 0/3/8/12/18 | 12 |
| 1 | 163 | 280 → 7 | 0/2/7 | 2 |
| 2 | 163 | 267 and 292 → 17, 273 → 16 | 0/2/6/11 then 17 or 16 | 2 |
| 3 | 162 | 267 → 14, 271 → 5, 297 → 12 | 0/1/4/10/14, 0/1/5, 0/3/8/12 | 1, 1 and 8 respectively |

In the last pair the root intervention restores the first
state difference at 274, including an actual root read at
274 and slot 22 at 283. It leaves 936 differing scheduled
points on 1, 4, 10 and 14 from 265 through 498. Preserve
the 0/22 path as a passing control. Add the screened timer
inputs and signed sequences for [162](../reference/fixtures/T422/uel0303-162-timer-inputs.tsv),
[163](../reference/fixtures/T422/uel0303-163-timer-inputs.tsv) and
[164](../reference/fixtures/T422/uel0303-164-timer-inputs.tsv)
as a union with the T415 measurements. A row retained there
applies to both windows. Check existing channels for equality. Bind by
numeric slot to the listed UEL0303 model only. Preserve root
and retained channels. Validate world XYZ and forward along
the entire path at each measured request, including fractional
phase and terminal hold. Recheck ordinary states and ordered
entries alongside every probe. Diagnostic recoveries are
separate from installed outcomes.

The screened composition reproduced all 69 requested world
positions and 68 of the associated forward vectors across the
four UEL0303 probes. At 294 without scouts, slot 18 retains
a pitch contribution beyond the calculated pose. Treat its
forward before aiming as a prediction only. The three-scout
timer phases in request order are `406087d0`, `4102f9e4`,
`41b1c0da`, `42080000`. All 14 points there agree, including
directions. The separate root read at 274 has no paired offset
and does not enter the timer counts.

## Land riders after transfer

The [timer measurements](../reference/fixtures/T422/timer-index.tsv)
and [contributing locals](../reference/fixtures/T422/timer-locals.tsv)
cover the UEL0303 selections. Apply the same numeric union to
the additional [measured paths](../reference/fixtures/T422/covered.tsv).
Preserve the existing rest transforms, scale, parent and selector
at every point. Both scout counts for these three riders reach
the same death groups. Sim-96 diverges on all twelve live jobs.

| Rider | Death action and slots | Transfer action and slots |
| --- | --- | --- |
| XSL0101 | 408 at 4, 8 | 409 held for zero duration, retain |
| XSL0104 | 413 at 0, 1, 2, 5, 6, 7, 10, 11, 12, 17, 18 | 414 at 5, 6, 10, 11, 17, 18 |
| UAL0303 | 87 at 0, 1, 2, 3, 6, 7, 8, 11, 12 | 88 at 2, 3, 7, 8, 11, 12 |

For each listed action use the lowercase unit ID, group number
and `-cargo-inputs.tsv` and `-cargo-values.tsv` suffixes in T422,
as in [408](../reference/fixtures/T422/xsl0101-408-cargo-inputs.tsv).
Match on the signed transform digest, preserve the action header,
frame count, other channels and timing. Use the T415 signed local
conversion, including the sign of W, prior to the ordinary controller
composition. Reject a shifted slot, parent, digest, missing or excess
channel. Keep DEL0204 as the unchanged live control. Recheck the
first changed owner state at 273 for XSL0101 and 272 for the
other two zero-scout riders. Score discrepancies in body, aim
and phase separately when the direct observations disagree
with an offline projection. Unloaded alternatives remain untested.

## Carrier at the first unequal draw

Replacing 408 slots 4 and 8 leaves the first XSL0101 live
difference at 273 in both pairs. At script tick 265, the ordinary
zero-scout run and the neutral observer agree on the rider
selection and draw 13. Draw 14 selects slot 30 on **URA0104**.
The scale draw agrees. The next reference draw is integer 121
in [50,200]. The candidate instead requests a float with lower
limit 0.4 and upper limit 1.

Use the previous skin at 265, under 0 → 6 → 22 → 30. The measured
height is 11.998266220092773 against water at 12, where sim-96
returns 12.744688034057617. The current reference skin gives
12.023666381835938 and misclassifies the branch. The second pair
reads 29 under 21 instead. Apply [opening](../reference/fixtures/T422/ura0104-192-impact-inputs.tsv)
held at 60 before [landing](../reference/fixtures/T422/ura0104-191-impact-inputs.tsv)
at phase 67.49999237060547 on the previous skin and 72 on the
current skin. Check the [measured locals](../reference/fixtures/T422/carrier-local.tsv).
Preserve the earlier independent takeoff action.
Apply the corresponding signed `-values.tsv` rows on 21, 22, 29
and 30 to the existing numeric bindings only. Preserve the rest
model, duration, scale `3d75c28f` and other action tracks.
First isolate these two actions with the original candidate rider.
Then retest all T422 jobs with applicable changes. Do not credit
a rider correction for an effect that follows the carrier alone.
