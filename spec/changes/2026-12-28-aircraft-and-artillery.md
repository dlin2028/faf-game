# Mobile artillery, missiles and aircraft fire

Use the [V2 weapon rules](../v2/README.md#weapon-queries).
Apply the [signed rest controls](../v2/weapons/controls.tsv)
of the confirmed detail-zero model only to a path that fired.
Use the table's zero-based parent, unscaled XYZ and WXYZ on
each contributing slot including the root. Preserve order,
scale, independent surfaces and earlier editions. Use the
native controllers. Do not encode target, body, timing or
shot observations as playback logic.

## Mobile weapons

Use the relative [action recipe](../v2/actions/) at priority
zero. Preserve a constant channel through inverse bind,
sampling and scaled composition, including binary32 rounding.
Accumulate 0.1 seconds per advance, clamp to the duration and
multiply by the rounded ratio of final index to duration.
Sample the adjacent frames using the V2 fractional rule.

| Unit | Launch path | Action, observed frame count and duration in seconds |
| --- | --- | --- |
| UAL0111 | 0 → 7 → 8 | Fixed |
| UEL0111 | 0 → 1 → 7 | AOpen01, 101, 3.3333332538604736 |
| URL0111 | 0 → 1 → 2 | Fixed |
| XSL0111 | 0 → 1 → 2 | AReload, 71, 2.3333332538604736 |
| UAL0304 | 0 → 1 → 2 → 6 | Fixed before aim |
| UEL0304 | 0 → 3 → 6 → 10 | AActivate, 61, 2 |

Keep B07 on UAL0111, Turret_Barrel on UEL0111 and Turret
on XSL0111 as the intermediate names. Retain case on the
lowercase missile. Both openers hold their last frame. Reload
starts after launch and clears before the next shot. On the
two artillery paths apply priority 10 heading on the first
child and pitch on the next. Apply priority 11 recoil there,
and on exit 2 for XSL0111. Test first advance, clamp and
subsequent launches. For [T237](../reference/fixtures/T237/method.md)
all 26 spawn positions match the selected exits. The five
shells have their own initial rotation.

## Aircraft

Use positive Y heading then negative X pitch in local space.
Positions and signed forward vectors are independently
observable. Retain the distinction between measured projectile
orientation and the orientation composed for a socket.

* [T238](../reference/fixtures/T238/method.md) uses fixed
  exits 1, 7, 5 and 3 on UAA0304, UEA0304, URA0304 and
  XSA0304 respectively. On UEA0304 use separate aft controls
  5 → 11 and 4 → 10. On URA0304 use 3 → 12, 11 and 2 → 9, 10.
  Apply both axes on each barrel independently.
* [T239](../reference/fixtures/T239/method.md) covers nine
  aircraft. UAA0203 uses 3 → 4 → 7, 8, 9, 10. Preserve the
  absent Turret_Barrel. URA0203 uses torso yaw on 2 then
  right yaw and pitch there. Apply only left yaw and pitch
  on 3. For DRA0202 the anti-air and ground aim controllers
  both act on 8 in that order at priority 10. The priority
  9 slaved exits 5 and 6 are separate root children and use
  the prior local rotation relative to bind. Keep their own
  translations. Check both ground bursts and alternating air
  fire. Use the [measured rotation rule](../reference/fixtures/T239/method.md)
  on the positive trace branch. XSA0203 uses 3 → 5 → 7, 8 and 4 → 6 → 9, 10. For
  UEA0203, DAA0206, UAA0303, XSA0303 and XAA0202 check the
  single outlets 3, 0, 3, 1 and 16.
* [T240](../reference/fixtures/T240/method.md) covers four
  aircraft. On XAA0305 keep separate controls 1 → 4, 2 → 5
  and 3 → 6. On XRA0305 preserve torso yaw on 2 and no yaw
  on 3. Apply independent yaw, pitch then recoil at 5 and 6.
  Check the intervening motion as well as launch. XSA0202
  uses fixed bomb 1 and separate air exits 3 and 2.
  On XSA0104 retain the transport links and side guns. Link
  4 Center_Turret → 7 Center_Turret_Barrel → 41. Slot 7
  uses identity. Preserve WXYZ words 3f800000 00000000
  00000000 b5e00000 at 4. Substituting identity changes
  11 of 34 center origins and all 34 signed directions.

## Verification

Admit only the three new loaded actions and four observed
projectile models already present as existence checks. Preserve
all unrelated bytes. Check the 23 changed models and three
actions with both writers. Require all 26 ordinary recordings
to agree on states, ordered view entries and checks through
their live caps. Keep diagnostic tail observations separate.
Repeat earlier firing, transport, AI, T114, T03 and T07 tests.

On Windows a transient sharing conflict can prevent publication
of a completed directory. Retry only that rename for EPERM and
EBUSY for at most two seconds in total. Verify the destination
is still absent at each attempt. Reject conflicts, links, other
errors and exhausted retries without replacing an existing
installation. Keep final package bytes and checks unchanged.
