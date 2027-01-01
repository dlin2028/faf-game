# T637 · From XSL0401 destruction to the first storm beam

## Map and recording identity

Use a private, explicitly derived test field. Do not change a game
installation, the generator output or the three earlier Actor Lab
fields. Start from [Syrtis Plateau](../reference/fixtures/T537/README.md)
in the existing seven-map library. Copy its terrain and save bytes
unchanged into a fresh diagnostic mount. Pin the complete files.

| Input | Bytes | SHA-256 |
| --- | ---: | --- |
| Terrain | 14,410,721 | `c8bd77137fe135ed10c8d63239ec774f904a8be37e2ae71109302685fbf6eae4` |
| Save | 40,331 | `d4eaefa43435cde6754d5d9fc6c84aef196d835f5fb5b5c8b2dfdc20c8e14eda` |

Assign the new prefix `/maps/lab_syrtis.v0001/lab_syrtis` to this
variant alone. Generate a two-seat sandbox scenario and match using
the same canonical Lua encoding, option order, synthetic owners, team
numbers 2 and 3 and seed 9821 as T113. Use name Syrtis Death Lab and
size 1,024 × 1,024. Both arms initialize armies and apply AREA_1 from
the save, rectangle (160,160) to (864,864). Require the measured ordered
mount digest for the new directory. Reject a different map, seed, mount
order, script, terrain, save, replay or player assignment. This profile
tests real Neroxis terrain and props with a diagnostic scenario. It
cannot establish unmodified map or service compatibility.

## Sequence

Keep the initial commanders on hold fire. At script tick 5 place a
passive army two URL0001 at (332,384) and a completed army one XSL0401
at (326,376) on land. Use the terrain heights and identity orientation.
Hold fire on both. At tick 9 apply 70,000 normal damage to XSL0401
from the second commander. Use the ordinary unit death sequence, waits,
wreckage, replacement and targeting. Do not create XSL0402 directly.
Keep the enemy in place before the death and do not issue an attack
to force a beam. Run through beat 220. Record target health, deaths,
replacement availability and starts on both arms.

## Observations

Instrument only the second arm. Before applying the lethal damage
record the starting state. Follow the death animation clock when
available, changes in layer and the actual storm creation call.
Observe random draws without inserting draws. Record the parent's
last observed body and the child's spawn transform independently.
Reuse the T636 name check during creation and T429 beam probe at
the actual muzzle read. Compare the root, named slot 1 and beam
slot 15 separately, then the target, beam activity, impact and damage.
Preserve caller inputs, returns and order. Do not infer the full slot
quaternion from the forward vector alone. Keep unavailable observations
explicit. An absent replacement or no usable target is a failed reach
test. Do not report it as a matching beam.

At each XSL0401 death burst record the effect name, scale, tick,
random draw index, active controller and actual slot with its full
parent chain before forwarding the request. Do not substitute a
periodic sample. Keep the four external root effects distinct from
the six named calls inside creation. Compare the selected death
action and conditional waits separately from beam activation.

Compare the ordinary and probe recordings against the same terrain,
scenario, save and pinned readers. Confirm neutral live behavior before
using the probe and pin every emitted event by tick and order. Compare
every live state, scheduled check, native report, view, ordered entry
and change of owner. Measure the first mismatch and repeat on sim-124
with only the three T636 local corrections. Distinguish a recovered
placement from an altered live outcome. Test missing events, a changed
initial position, altered muzzle and trigger order as negative cases.

## Observed controls and isolated trials

The pinned pair selects death action 435 at tick 9. The first
burst precedes that action. The six actual selectors resolve to
slots 2, 12, 10, 5, 4 and 2 at ticks 9, 29, 31, 32, 33 and 69.
Follow the screened parents and record all 20 selected path inputs.
The subsequent replacement issues six named creation requests,
four requests on −1, two on 0 and 84 on Muzzle. There are 39 beam
starts. Do not count every emitter as a start.

Use the measured slot 0 rest as the constant root for group 435.
Replace the existing track at index zero with that XYZ and WXYZ
at all 121 keys. Append precisely slots 1, 2, 4, 5, 6, 8, 10
and 12 in that order from the measured local channels. Each of
the seven columns gives a single repeated word or one word per key.
Read hexadecimal words as finite binary32 values, preserving signed
zero. Verify every frame digest over interleaved little-endian values.
Retain four seconds and scale `3d2c0831`. Retain the independently
generated mesh and the unobserved variant 436. Preserve the aiming
controller on the head. Compare fractional phases and terminal holds
at the actual operations. Test root alone, descendants alone,
the complete action, and the separate T636 XSL0402 socket alone
and in combination. Require equal draws, replacement time and target
on all arms. Check each arm against both ordinary and probing records.
Keep the failed first analysis that counted only ten creation effects
separate from the corrected 96-request interpretation.
