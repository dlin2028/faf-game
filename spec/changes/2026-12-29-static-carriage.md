# T424 · URL0306 loss from an air transport

In T414 S51 the first unequal state for sim-96 with the right51
intervention is beat 25789. At 25788 the numeric water request
selected URL0306 slot 8, loop 0.6000000238418579. Surface Y was
15. The reference read 14.965303421020508 and followed the shallow
branch. The candidate read 15.221625328063965 and took the above
branch. The measured wait words were `3f3f51c2` and `3f32a11e`,
with cursors 152 and 138. The controlled test uses a different
water height. Preserve this earlier observation separately.

## Inputs

Use the [T422 drop schedule](2026-12-29-cargo-water.md) with a
single URL0306 on URA0107. [T306](../reference/fixtures/T306/transport.tsv)
gives class 2 and two medium positions among six seats. A prior
mixed-fleet run attached UAL0202 to Attachpoint_Med_01 at 40.
This establishes a working medium seat. Record the actual URL0306
assignment in each trial. The later S51 pre-impact measurement found two URL0306 riders on
medium seats 27 and 28. This single-rider trial isolates the water
selection and excludes that additional load.

On the flat field use engine seed 9821. At script tick 5 spawn
army 1 carrier 1 at (112,25,108) Air and rider 2 at (112,16,112)
Land, identity rotations and hold fire. Order loading at 10,
move to (112,12,204) at 100, kill only the carrier at 250.
Observe through 499 and compare complete states through beat 500.
Use the same script commands in the ordinary and probe arms.

Try zero and one prior scout losses in `staticPilot`. For
`staticScouts` vary counts 2 through 12. At tick 6 create and kill
each successive UEL0101 in army 1 on Land at X = 96 + 16 times
the zero-based index modulo 8, Y = 16, Z = 64 for the first
eight, then 80. Keep this bounded variation local to T424.

## Controls and observations

The [V2 roster](../v2/attachments/roster.tsv) selects
`/units/url0306/url0306_lod0.scm`. There are no declared death
or fold actions. Require the correct model read in all four
traces and record any unexpected actor clip or clock. Lack of
a clock does not prove the absence of aiming or other controls.
Preserve the T422 animation checks for animated actors.

Use the [signed V2 local XYZ and WXYZ](../v2/attachments/controls.tsv)
for all 12 numeric slots. Scale XYZ only by `3dcccccd`.
The parent array is −1, 0, 1, 1, 1, 2, 3, 4, 0, 0, 0, 1.
Parent differences at 2–7 and 11 and rest differences at 2–9
and 11 are structural leads. Slot 8 is a direct child of 0
with unscaled local words `bf97c8d5 a72f3610 c01be98e 34800005 b4a88856 3f800000 34e88858`.
Compare signed body WXYZ after Lua XYZW conversion, sampled
slot world XYZ and forward every script tick from 5 until
removal. Keep unmeasured world rotations open.

Require live membership before move and loss, parent, seat and
release. Report censored removal separately. Count an actual
timer selection only on the observed integer draw, numeric
request, pose, complete parent path and associated offset.
Report direct reads, periodic controls, absent requests and
height-derived branch changes separately. Compare paired runs
in order including helper draws, effects, states and checks.
Keep the first differing tick, field, slot and input. Require
neutral probes before attributing a live divergence.

## Verified pilot and correction scope

Both trials attach at 41 on Attachpoint_Med_01 and release at 250.
The passenger is a member with parent 1 and health 350 at both
commands. It leaves observation at 450 without scouts and 443
with one scout. Both probes have zero URL0306 clip paths and
zero death or fold clocks. The first unequal scheduled control
on sim-96 is slot 2 X at tick 5. Apply the screened V2 local
transforms only on the URL0306 model and its verified scale.
Resolve parents before children. Retain numeric ordering, signed
rotations and the existing correct 0, 1 and 10 controls.

| Slots to correct | Required chain | Measured scope |
| --- | --- | --- |
| 2, 3, 4 | 0/1 then the respective slot | All sampled, slot 4 also selected at 292 without scouts |
| 5, 6, 7 | 0/1/2/5, 0/1/3/6, 0/1/4/7 | Every periodic frame |
| 8, 9 | 0/8 and 0/9 | S51 and pilot timed requests for 8, one-scout requests for 9 |
| 11 | 0/1/11 | Every periodic frame, retain any extra candidate selection as unmatched |

Compose the scaled signed local XYZ and WXYZ through the
contributing parents from the relevant body. For these two
probes, use the previous script tick's body on ticks 33–40 and
the current body again from 41. The previous body accounts for
all 96 exceptional points per probe, twelve at each of eight
ticks. The other 5,244 and 5,160 points respectively use the
current body. This identifies which sampled body fits the
measurements. It does not establish a general delay for other
units, a change to the carrier motion, or an animation channel.
Keep exact local rest terms even on the eight delayed frames.
At the actual timer use the body observed at the request itself.

The first zero-scout timer at 268 and its repeat at 273 use
slot 8 on draws 16 and 24. Both read world XYZ words
`42e140e5 414002c5 43503256` with forward
`b9bb06ab 3b35f87d bf7fffbc`. The body XYZ and WXYZ are
`42e17da7 41400000 435070b1 3f7ffff0 3ab5e72d 393b46e3 b4efa1a7`.
Y is 12.000676155090332 compared to 12.255290031433105 on
sim-96. Both are above the surface. An isolated slot 8 layer
recovers both reads while the slot 4 request at 292 still differs.

With one scout, slot 9 at 278 on draw 35 reads Y
11.985713958740234 against 12.305079460144043. The derived
side changes. The next reference timer selects slot 1 at 289
and the next candidate timer selects 11 at 291. Preserve them
as unmatched requests. The four installed pilot jobs agree
through beat 500 on the live streams. These marker changes
alone do not reproduce S51's state divergence.

## Repeat

From a clean project export, choose a new directory for each
plan. The [differential harness](../../tools/differential/README.md)
documents the pinned paired runs. Use the same case files for
both providers, with private native captures held by the reviewer.

```powershell
node tools/differential/main.mjs plan --family staticPilot --out ../checks/static424
node tools/differential/main.mjs plan --family staticScouts --out ../checks/static424a
node --test tests/differential-static-carriage.test.mjs tests/differential-cargo-water.test.mjs
```

Use `summary.cargo[].static` for the rider model read on each
arm, unexpected actor clips and clocks, paired timers, missing
operations, first unequal timer component and slot 8 counts.
Read `trials[].events.first` for the earlier ordered marker
comparison and `trials[].first` for the first live stream
difference. The zero- and one-scout pilot and counts 2–12
are 13 pairs, 26 jobs total.
