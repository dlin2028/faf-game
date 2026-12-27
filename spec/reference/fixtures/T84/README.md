# T84 · Three moving launchers in FAF 3840

The [URL0001 delay comparison](rg-findings.md) tested the remaining
model and walk combination at both delays. The remaining sections specify follow-up tests.
The public [sim-31 designs](../../../forms/editions.md)
encode to all six [T76 file identities](../T76/interventions-files.tsv).
The same three keys account for 159 live differences and 13 later
differences in the [sim-31 comparison](../T80/keys.tsv).

The [first idle checks](idle-findings.md), [two heading controls](turn-findings.md)
and [settled interval](settled-findings.md) qualified one location change
on [URL0402](location-findings.md) and three alternatives on
[UAL0401](head-findings.md) for testing. None restored a live update.

## Which control to test

| Field and owner ID | Gameplay object | Beam selector in the authored model | Walk channels on its parent chain |
| --- | --- | --- | --- |
| final3 URL0402, 94 | 1342177294 | Center_Turret_Muzzle 35 → 10 → 0 | None of 18 |
| final2 UAL0401, 95 | 1342177287 | Head 5 → 2 → 0 | Torso 2 only, of 7 |
| final3 URL0001, 0 | 1342177280 | Center_Turret 7 → 5 → 2 → 0 | Torso 2 only, of 7 |

The [case table](cases.tsv) joins the [observed selectors](../T06/model-queries.tsv)
and [parent and launcher identities](../T76/identity-objects.tsv) to
the independent models. The beam selector is argument 6 of the
collision beam constructor. Aim arguments are separate observed uses.
Slot chains, part counts and channel order describe only this project's
models. A name hit cannot prove how a runtime controller used a channel.
Keep entity IDs as decimal strings. In particular, owner 0 is valid and
actor sequence numbers differ from owner IDs.

The [interval table](intervals.tsv) splits the [T76 substitutions](../T76/interventions.md)
at the inclusive live stop of 60. R denotes the reference value, F the
full generated value. M and W denote two distinct alternatives on the
same key and beat. They have no meaning across beats.

| Owner | Only the model changed the result | Model, walk and pair each gave distinct changes | After 60 |
| --- | --- | --- | --- |
| URL0402 | 5–12 | 13–60 | Four distinct values at 61–62 |
| UAL0401 | 5–12 and 55–60 | 13–54 | Model only at 61–71 |
| URL0001 | None | 12–58 | None |

That is 22 live rows sensitive only to the model and 137 sensitive to
both file selections. Each pair reproduced F on its key. The [T06 actors](../T06/actors.tsv)
received successful move orders at 9. The [driver](../T06/build-inputs.mjs)
tested horizontal displacement greater than 0.5 at 53 relative to
order time. All three passed. Beats 5–8 precede the order. The records
give no first or last moving tick on these fields. The clip-sensitive
windows do not establish those ticks. Each object reported disabled
only at its recorded samples. URL0001's object existed from beat 0.

## First comparison on the current fields

Use the [T76 controls](../T76/interventions-controls.tsv) and the
[T78 observation rules](../T78/README.md). For final3 add one
observation pass each to R and 02C. For final2 do the same for R and
01B. These four passes assume verified plain files. Repeat missing
controls before comparing. Retain the original movement script and
separate the following two observations.

1. For URL0402 and UAL0401 verify the exact owner handle, both parent
   and launcher, disabled status and absence of orders, movement,
   attack and build activity through tick 8. Require the owner's own
   position and heading to agree at 5 and 8. Treat 5 as a creation
   transient. At 8 only, on a qualified idle pair, compare the disabled
   object's ordinary world position and orientation in the owner frame.
   Use no joint or muzzle query. If any criterion fails, record the
   reason and take no spatial reading.
2. For each owner record just command acceptance, movement start and
   end, first subsequent idle with command complete, attack, build,
   activation, creation and removal transitions. Use the earlier
   [T39 activity method](../T39/findings.md). End the observation at
   tick 60 and flag still-active orders. Compare tick events with entry
   intervals separately. No moving spatial samples. Locate URL0001
   by its own ID and record events only. In final3 the 02C pass
   provides a negative control on that owner's key.

If idle behavior differs, repeat the two relevant arms on an independent
level field at a perpendicular starting heading before freezing a
proposal. Keep one other placement out of design. If the object is
absent or active, or its idle measurements agree, leave static controls
unchanged. An opaque digest cannot supply a missing behavioral target.

### Minimal independent interventions

* **URL0402 first.** Slot 35 has no children or directly bound parts.
  Test a single constant local correction to this leaf only if the
  measured idle discrepancy repeats in the owner frame. Use a location
  change alone for a location discrepancy. Test any angular correction
  separately. Recompute its inverse bind. Preserve parent 10, all
  independent geometry and the walk. Compare model only and model
  plus the unchanged authored walk against 02C and 02CD. A failure at
  13 after an exact idle result isolates remaining work to the later
  interval. The 18 authored tracks animate six legs. A clip swap can
  remove a contribution or change controller behavior. It does not
  establish direct leg control of the weapon.
* **UAL0401 second.** The beam uses Head 5. Head_Muzzle 18 is a
  separate aim input. Head carries 11 parts and parents 17 and 18.
  For a confirmed idle difference test a fixed head correction only,
  compensating the two children's authored neutral locations and
  orientations and renewing affected inverse binds. Preserve all
  shape and skin assignments. Recheck aim, projectile creation,
  first damage and removal in a fixed stationary-target order.
  For residual movement effects, compare with and without the one
  authored torso channel on the same candidate. Keep the six limb
  channels, duration and frame count identical. This diagnostic tests
  dependence on the channel and is ineligible for adoption.
* **URL0001.** Preserve the [F8 stationary model](../T34/f8/README.md)
  and [G0 walk](../T38/variants.tsv). T38 torso controls, T39 static
  limbs and [T55 waist trials](../T55/native-findings.md) left helper
  failures. Check the missing file combination below before proposing
  a new design. Keep the builder and aim consumers of Torso 2 intact.

## URL0001 · Complete the short and long delay comparison

Use only the existing [short and long recordings](../T39/inputs.tsv).
The [T39 passes](../T39/passes.tsv) and [T55 passes](../T55/native-passes.tsv)
cover reference RR, model only GR and model plus walk GG. The first
letter denotes model origin, the second walk origin. Neither table
includes RG on these schedules. T76 tested that selection on final3
without the same construction event.

First screen **two ordinary RG readers**, one per recording. Use the
read-only reference model and only the existing generated G0 walk.
Verify the [input hashes](../T39/sources.tsv) and positive reads of
both. Recheck RR, empty mount, GR and GG before relying on them.
A qualified repeat adds only the earlier army and supplemental ID
passes per recording, subject to the same [observation limits](../T39/README.md).
Retain only the existing one-time whole-unit comparison where allowed.
No extra position, pose, trajectory or helper query.

Both [prior schedules](../T39/orders.tsv) reported movement from
53 to 164. The calibration first qualified as idle at 166. Keep the
common prefix through 166 and the following fixed commands.

| Case | Order | First building | Both helper births | GR failures | GG failures |
| --- | ---: | ---: | ---: | ---: | ---: |
| Short | 167 | 169 | 170 | 0/630 | 630/630 |
| Long | 196 | 198 | 199 | 0/642 | 0/642 |

Compare both helpers at birth and through removal, the primary beam
independently, every unit event, building and focus, economy and
scheduled checks through 620. If RG reproduces GG's short failures
and long recovery on the helper keys, F8 is unnecessary for that
pattern on this route. If RG and GR both match RR on short helper
keys while GG differs, the two substitutions interact. Separate a
third value from an exact GG match. Preserve any unexpected change
in movement, birth or focus as a separate outcome. A delayed recovery
does not justify changing a command, timer or player input.

## Admission and regression

Use fresh isolated profiles and the same unmodified offline reader,
recording, field, commands and 5,334 registrations. Check identifiers,
observed file origins, hashes before and after, warnings, script
faults and status. Require observed files to equal their corresponding
plain state, check, view, ordered-entry and registration files.
Retain short or rejected output separately. Keep live and later
comparisons apart. Compare computed checks 0 and 50 on both creation
fields. Only final2 stores the report at 50. Final3 can exit 0 with a
difference there.

Freeze any new design first. Require no newly differing key, event,
unit sample, state or check on the individual or complete controls.
Require the intended improvement to repeat on an independent placement.
Protect all twelve exact F8 stationary trials, both travel cases and
both delay schedules. Keep the [T38 restrictions](../T38/README.md)
and [rights boundary](../../rights.md) throughout. Never inspect or
infer a reference animation or moving helper path. Pass only screened
functional outcomes. Run `node --test evidence.test.mjs` to check the
offline joins and six independent encodings.
