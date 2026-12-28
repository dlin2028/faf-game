# Finish six active firing assemblies

[Sim-44](../reproduction/sim-44.md) loads these six units in full games
on the project's maps. The existing designs leave one or more of their
firing, aiming or recoil points unresolved. All nine T113 controls below
activate on the pinned reference. None matches the sim-44 live stream.

## Scope and composition

On 28 December specification reviewers checked [T01](../reference/fixtures/T01/pins.tsv),
[T06](../reference/fixtures/T06/access.tsv), the [declarations](../inventory/attachments.jsonl)
and [slot checks](../inventory/attachment-reference.tsv) at the winning
providers. Use the [functional mounts](../inventory/active-mounts.json)
only at LOD0. Retain all art, surface weights, idle brackets and
unused selectors, including confirmed absences. A record specifies
the total slot count, scale and the controls that participate in play.
Each row gives slot, parent, selector, XYZ in parent-local world units
and optional WXYZ. Omitted orientation means identity.

Convert distances to model space by dividing by the decimal scale.
For XSL0303 only, round the divisor to binary32 first. Round each
quotient and orientation component once to binary32. Apply the
[linked frame rule](2026-12-27-attachment-frames.md). Preserve other
brackets at their existing world rest positions. Require the correct
count and existing names on all controls. Replace a reserved bracket
only when empty. Validate the linked selector and parent after placement.
Reject changes to another unit, unsupported level or existing effect.

* UAS0302 targets 0, 3, 2, 1, 10, 11 in that order. Use the second
  barrel of each of three guns for the engine's recoil slider. Each
  shot precedes recoil. The crossed defensive racks 12→13 and 13→12
  repeat a single muzzle twice per event. Leave acquisition and the
  partial-cycle reset under normal rules.
* XAS0306 targets 1 and 2. The front bank aims at 13 and cycles
  15, 14, 13, 12, 11 twice. The back bank aims at 18 and cycles
  16, 19, 18, 17, 20 twice. Preserve package pitch and yaw control.
  The four defenses use 7, 5, 8 and 6 independently.
* XSL0303 targets 2. Mount the two side outlets on the separate
  barrels. The middle recoil slider uses slot 7 under a passive
  support. Keep the current project label for that support. Slot 11
  requires a seabed shooter for the water attack. The A29 slider
  [observation](../reference/fixtures/T46/a29-requests.tsv) alone
  cannot establish the side firing behavior.
* XEB2306 spins 3 around Z during charge. Aim through 6 under 3.
  Launch through 5 under 2. Keep the spin out of the launch path.
  URB2104 aims with 5 then fires 5 and 6 a tenth of a second apart.
  Preserve Floatation at 2 and the intervening barrel support.
* XEL0306 deploys a common launcher at 4 before charging. See the
  [two new reads](../reference/fixtures/T137/access.tsv) and
  [timing constraints](../reference/fixtures/T137/animation-timing.tsv).
  T06 saw the model and all three named ports. The ordinary dart
  replay first exercises the two animations. The launcher alone in
  this chain changes during opening. Interpolate an independent X
  pitch from zero to −40° with 3t²−2t³ for t from 0 to 1 inclusive,
  holding the pivot fixed. Encode W and X using cosine and sine of
  the half angle. Reload runs on a second additive animator. Give it
  the rest transform to add zero rotation. The completed opening
  continues to hold −40° during reload under sustained fire. Preserve
  native priority, speed, charge, repack and reversal. Do not add
  runtime overrides or animate the individual outlets.

## Resolve the common ground target

With the shooter controls applied, three live trials still diverged.
Replacing only the reference UEB1301 model with the sim-44 target
reproduced the first bad state at 10 in flank, 30 in cannon and 9
in dart. [T15](../reference/fixtures/T15/targets.tsv) records the
four target slots. A specification reviewer rechecked the T01 provider
and T06 read, then verified these four effective targeting positions.
The previous installation coalesced them at the center.

| Slot | Name | Right | Up | Forward |
| ---: | --- | ---: | ---: | ---: |
| 1 | Target01 | −1.1384236 | 2.2210884 | 0.599381792 |
| 2 | Target02 | −0.594625704 | 1.83909624 | −1.07684568 |
| 3 | Target03 | 1.2825372 | 1.83919384 | 0.054249656 |
| 4 | Target04 | 0.77336712 | 2.22038528 | 1.05350352 |

Preserve the independent generator housing and all five labels.
Mount the points under root 0 at zero translation with a −90°
X rotation, equal magnitudes rounded from √½. Use (right, −forward,
up) in the local axes, divide by 0.08 and round once. No clip or
additional rotation applies. Check all three cases before changing
any shooter. Keep the no-ammunition, naval and aircraft controls.

## Preserve the cannon reload

With only the common target corrected, flank and dart now agree.
Cannon matches until 125, then the XEB2306 reload requests
`Exhaust` and the next burst fails. The reference weapon declarations
list only firing and aiming points. A separate positive runtime
request and a specification review of the T01 effect consumer place
this control at 4 under 2. Add it to the [mount table](../inventory/active-mounts.json).
Keep the spinning barrel and both outlets fixed relative to the
previous test. Require the full three bursts of fifteen shots and
no missing selector warning.

## Activation controls

Reuse [T113](../reference/fixtures/T113/inputs.tsv) trial 40, seed 9821,
with the commanders held. Create both actors at 5 with identity heading.
Default to holding the target and ordering a normal attack at tick 8.
The two defense cases activate both sides with only the enemy ordered.
Use Land Y16, Water Y12, Sub Y8, Seabed Y4. Pairs are X and Z.

| Trial | Actor | Other actor or action | Cap | Sim-44 first difference |
| --- | --- | --- | ---: | ---: |
| guard | UAS0302 Water 192,184 | URS0304 Sub 64,174 then 64,194 attack the surface there at 8 and 58 | 450 | 119 |
| slew | UAS0302 Water 112,172 | UES0302 Water 154,172 | 250 | 18 |
| veil | XAS0306 Water 112,214 | XES0102 Water 112,172 attacks it | 250 | 10 |
| sweep | XAS0306 Water 64,172 | UES0302 Water 192,172 with UES0103 spotter at 183,178 | 450 | 29 |
| flank | XSL0303 Land 112,64 | UEB1301 Land 116,82 | 220 | 10 |
| dive | XSL0303 Seabed 112,172 | URS0201 Water 112,190 | 220 | 10 |
| dart | XEL0306 Land 112,64 | UEB1301 Land 112,112 | 350 | 9 |
| cannon | XEB2306 Land 112,64 | UEB1301 Land 112,112 and friendly power at 87,55 | 300 | 29 |
| flak | URB2104 Land 112,80 | UEA0107 Air 120,24,94 moves to 104,94 at 8, automatic fire | 220 | 12 |

For dart and cannon add a held UEL0105 spotter at 104,108. The
first dart launches at 35, 45 and 55 instead of 20, 30 and 40.
Require the actual missile births and all live state, check, view
and ordered entry streams. Repeat the controls with sampling. Keep
post-cap traffic separate. Preserve prior exact starts and controls.
