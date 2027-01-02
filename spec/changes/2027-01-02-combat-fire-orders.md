# T766 · A peer order that changes combat

Use the [T764 control](2027-01-02-one-seat-combat.md) for both Player
roles. Keep the same Player click, commands, installations, local
controller, authority, two copies of Syrtis Plateau, map identities,
normal speed, closure limits and outcome rules. Retain a distinct native
recording from each writer. Record the actual seed and command timings.
A fresh game can differ in both. Compare streams within one game.
Across games compare the observed mechanism with the controls.

## Input

Follow the [T762 keyboard procedure](2027-01-02-x86-keyboard-order.md).
Use only the verified original peer's child game view. Never change
system input, focus, installation files, profiles in use or settings.
Do not send a pointer event. The specification review of this pair of
commanders and the default 3840 bindings predicts the sequence below.
Keep this observation scoped to the tested pairing.

After the normal landing interval select the commander with comma
(188). Allow 120 ms pressed and 750 ms after release. Then use left
bracket (219), pressed 130 ms, with 870 ms after each release before
the next press. Keep down and up timings and scan codes. Test two
presses to hold and a third press in a separate game to restore fire.

| Step | Expected opcode 11 key | Value | Observed sim state required |
| --- | --- | --- | ---: |
| Initial | None | None | 2 |
| 1 | SetFireState | ReturnFire | 0 |
| 2 | SetFireState | HoldFire | 1 |
| 3, restore only | SetFireState | HoldGround | 2 |

Add two local replay producers, `syrtis-hold` and `syrtis-restore`.
Require the T764 Player Move and normal startup assignments, single
advance steps, two seats, the verified revision and the mixed-pair
options without an explicit fix setting. Scope is `two-seat` in both
cases. Require exactly the listed changes in order on increasing
positive prior-advance counts before end, by the peer on its own
commander. Keep their file offsets. These are property changes, separate
from the single unit order. Reject a different property or value,
duplicates, missing changes, another unit, a foreign seat, startup or late
changes, explicit attack, extra orders, self-destruction, missing or
unequal reports and reversed roles. Keep the earlier producers strict.

## Effect

For the unchanged T764 controls and both variants, compare both live
results and all four clean readings per game as in T764. Keep ordered
events, recorded checks, every live beat and later output distinct.
Then append an observation to a diagnostic map script copy only.
Require both writers on both providers to reproduce their original clean
states, checks, ordered data, results, registries and end before using it.
Require the complete two-commander T764 samples on ticks 1 through end
plus one, including destroyed or missing commanders. Record numeric fire
state in tick order while alive. Report the first tick of each change
and its signed difference from the corresponding native prior advances.
Require the expected state before contact and through live combat.

Observe the normal gun separately from the death weapon. The screened
3840 binding for UEL0001 is gun 1 RightZephyr, muzzle slot 26. URL0001
uses gun 2 RightRipper, muzzle slot 22. Skip the dummy first gun there.
Record each call immediately before the original gun produces a
projectile. Measure tick, owner, weapon, actual selector, live fire
state, muzzle XYZ and forward. Call through exactly once with unchanged
arguments and return the result unchanged. Distinguish an empty return
from a live projectile. Record entity, XYZ, quaternion WXYZ from Lua
XYZW and initial velocity for each birth. Preserve signed binary32
values and the parent and control path where observed. No rotation
may be inferred from the forward vector alone.

Locate the first observed loss from health, death or disappearance.
Use only strictly earlier ticks to test for ordinary fire and health
loss. Record later damage separately, including any death blast.
Require a closing distance, the Player firing and the defender taking
damage. For a hold, require the peer to enter state 1, no ordinary
peer projectile before death and no earlier Player health drop.
For restoration and the idle control require births and earlier damage
on both sides. Do not assume the ultimate winner. A missing observation,
a changed probe or an unproven control cannot show suppression.
Play the untouched files on the other desktops and retain x86's
unavailable timings and internal state as unknown. All evidence is local.

## Death and release controls

The reviewed death route uses Fire on gun 6 for UEL0001 and 5 for
URL0001. It can apply damage even on HoldFire. In the diagnostic
copy alone, observe entry to that call, tick, owner, current live
state if available and death origin. Preserve its return values.
Count a death call independently of any normal projectile. Use the
earliest observed death call or sampled loss as the damage cutoff.
The restored case changes the state before contact to test whether
the same command sequence restores ordinary combat. It does not
test an order to release fire during a firefight.

Use T764 m01 and m03 as the idle controls. Label separate T766 games
m01 and m03 for hold with the Player hosting and joining respectively,
and m02 and m04 for restoration. Preserve script samples of the
same signed motion quantities as T764 in a separate stream from
the added weapon observations. Require each control's original
motion samples to match exactly before relying on those observations.
