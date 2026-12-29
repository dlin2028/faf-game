# Gameplay attachment measurements · T251–T261, T264–T266

Use the [T246 reader and recordings](../T246/method.md) with the same
field, registry, armies, packages, engine, seed and mount order. Follow
the [handoff procedure](../../../changes/2026-12-28-simulation-attachments.md).
The specification team kept the reference code, original models, recordings,
binary inputs and working observations private. Only the functional controls,
test measurements, comparison results and identities pass to implementation.

## Method

1. Find the first unequal completed state and next scheduled check in an
   ordinary read. Compare ordered packet entries there. Distinguish entity,
   contact, projectile and order changes from consequences on later steps.
   Retain identical command bytes through the diagnostic window. Check the
   shared prefix against the ordinary read. Exclude the forced delivery at
   the end of any shortened diagnostic input.
2. Use separate private local readers to observe the same actors, clock and
   operations on each side. Keep script tick, callback sequence, event stage,
   acquired target, requested selector, current model, parent, owner, layer
   and active controls separate. Record the body and the simulation's slot
   XYZ and forward vector. Sample before and after attachment, release,
   transfer, destruction or a relevant conditional draw. A script observation
   can precede the corresponding completed state.
3. Compare each contributing local and parent on the same body before
   attributing a world-space difference to model inputs. Use the
   [V2 evaluator](../../../v2/evaluate.mjs), model-space XYZ, binary32
   scale and WXYZ. Convert any Lua XYZW values first. Decode each signed
   hexadecimal word as a binary32 bit pattern. Calculated world quaternions
   depend on the measured inputs. A forward vector alone cannot establish
   an arbitrary orientation.
4. Rebuild the path independently and verify it against the measured XYZ and
   positive-Z directions. A different result on another branch remains a
   separate observation. Remove the observers and rerun the original
   recording to measure the actual change.

## Routing and sample sets

| Case | Recording and trigger | What to compare |
| --- | --- | --- |
| T251 | A22, XSL0101 firing at 2519 | [Target order](targets.tsv), [moving victim](A22-2519T-victim.tsv), [selector positions](A22-2519T-point.tsv) and [birth](A22-2519T-birth.tsv). Join tick, sequence and actor before applying the heading. |
| T252–T254 | Static consumers, selected model and action paths | Use the [attachment inventory](../../../v2/attachments/README.md). Check [boarding](../T254/boarding-stage.tsv) and [water](../T254/water-stage.tsv) independently of action availability. |
| T255 | A01 at 4794, A02 at 4738, A05 at 4638, A08 at 4753 | Compare [poses](../T255/verified-world.tsv), [engineer bodies](../T255/engineer.tsv) and [reverse clocks](../T255/A08-4753W-controls.tsv). At the release the raw phase rounds to 37.999996185302734 and selects key 38. |
| T256–T257 | A52 at 3466 and A01 at 5007 | Follow the rider root and [UAL0201 slot 5](../T256/A52-3466-controls.tsv) or [UAL0101 slot 3](../T257/A01-5007-controls.tsv) separately from carrier seat 1, including lift and following poses. |
| T258 | A02, step before 6132 | Compare [XSA0107](../T258/sink-world.tsv) with [surface height](../T258/sink-waterline.tsv). Check [subsequent random draws](../T258/water-draws.tsv) before attributing the two later projectile differences to aim. |
| T259 | A01 at 6187, A05 at 7317, A08 at 10098 | Check the [two water decisions](../T259/waterline.tsv) and [fold](../T259/A08-10098-stage.tsv). DEL0204's fold clock is unresolved. Its contributing root value is constant. |
| T260 | A29, five upgrades and two construction water actions | [Receipt](../T260/receipt.tsv), [intervals](../T260/transitions.tsv), [coverage](../T260/coverage.tsv) and [order](../T260/order.tsv). |
| T261 | A39 at 5129 | Check all [eleven slots and signed local stages](../T261/A39-5129-local.tsv) against the [209 observations](../T261/A39-5129-stage.tsv). Slot 7 crosses below the surface while the opening is paused. |
| T264 | UEL0307 case-sensitive passenger lookup | The [duplicate-name search](../T264/duplicates.tsv) explains why the returned slot is 9. |
| T265 | Generated actions on retained models | [The second set of pins](../../../v2/attachments/mixed-87.tsv) checks all 64 changed bindings against the corresponding model and action. |
| T266 | A22, follow the torso and both arms | Use [measured angles and release stages](../T266/method.md). Check the later callback separately. |

## Limits on intermediate data

T255's intermediate columns describe the earlier diagnostic calculation.
For example, its A05 tick 4628 root reports zero on Z. The T254 relative
calculation at the same held frame gives 1.7763568394002505e−15. Both
produce the same measured world position. Use the T254 order of operations
and test the T255 world values against [body inputs](../T255/engineer.tsv).
Do not round the local transform to zero.

In T260, poll the seven unit types every ten script ticks from tick 5,
then sample each discovered active control every tick. Use relative
playback on the current local after any preceding Y rotation. The
[reduced sample](../T260/activation.tsv) retains the first two, middle,
last and first fractional observations per type, deduplicating overlaps.
Join the body index to [poses](../T260/poses.tsv). The full comparison
uses 21,066 active clocks and 34,521 slot observations. Verify signed
local XYZ and WXYZ, world XYZ and WXYZ, observed XYZ and forward in that
order. No water reversal or interrupted upgrade was seen on these seven
types in this recording.

Run `node --test tests/attachment-actions.test.mjs` in the repository.
The [edition report](../../../reproduction/sim-87.md) distinguishes tests
of a reconstructed control from results on complete recordings.
