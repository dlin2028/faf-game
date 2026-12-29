# T325 | Radar acquisition and personal shield

Run two pairs on the T305 flat Actor Lab, match seed 9821. Give each
case an ordinary run and a diagnostic run. Change only the UEL0303
shield command at script tick 30 between the enabled and disabled pairs.

The T306 flags, behaviors and weapons tables identify UAL0301 with
vision radius 26, no radar and a 300 damage projectile at radius 1 to
30, one volley per second. UEL0303 has no radar stealth, a 2,400 HP
hull, a 700 HP personal shield, 12 second recharge, 25 energy per
second maintenance, and RULEUTC_ShieldToggle. URB3101 radar radius is
116. The distance 29 is inside the attack range and outside the listed
vision radius. Require observed intelligence and acquisition transitions
before asserting radar-based firing.

## Inputs

* At tick 5 create UAL0301 on army 1 at (96,16,96) with automatic fire,
  UEL0303 on army 2 at (125,16,96) with weapons held, and UEB1201 on
  army 2 at (176,16,72) for power. Keep starting commanders on hold.
* At 30 send the tested shield toggle. Leave both units stationary.
* At 60 create URB3101 on army 1 at (64,16,96). Do not issue an attack.
* At 126 set the attacker to hold fire. Allow shots already in flight
  to land. Continue until cap 300, with the end marker at 299.

## Observations

In both modes record each input and compare the target's hull, shield
points, on state, toggle state and army 2 energy usage at 24, 35, 59,
100, 140, 200 and 297. Record every scripted event as DIFF, script tick,
kind and fields delimited by pipes. Use enough decimal digits to
recover exact binary32. Distinguish script observations from completed
state indices. In diagnostic mode sample every tick from 5 through
298 including radar enabled, radar contact and direct visibility,
weapon target, hull and shield health, shield status, stored energy
and use. Record the chosen weapon target again at native projectile
creation, body and projectile world XYZ and WXYZ, chain 0,3,7,12,14,19
world XYZ and forward directions, selector and initial velocity.
Use the original function once per request and forward its return.

Check ordinary/probe state digests, checks, army 0 views and ordered
entries through 300. Validate marker order, known boundaries, actual
acquisition and shot selection, target survival and damage, then
compare collapse, recovery and hull outcomes between conditions.
A shield bit command alone does not demonstrate a live shield.
