# T704 · Direct fire from a moving aircraft

Use the [T674 coverage](../reference/fixtures/T674/operations.tsv)
as the selection snapshot. From the T306 capabilities and weapons,
select base IDs using RULEUMT_Air with a Direct Fire projectile.
Require movement, targeting and weapons to be untested in that
snapshot. This selects 14 mounts on ten aircraft. Preserve the
one-based live weapon index, label, rack and muzzle order. Do not
drop other weapons from the game or attribute their shots to the
selected mount.

## Order and observations

Use the flat field and the T450 strike schedule. Start at (64,25,96)
facing east. Place UAB0101 at (80,16,96) at tick 8. At tick 10
release the hold and issue attack on that target. Keep the aircraft
under normal engine control. Use seed 704, checks through beat 400
and the same health sampling times as T450. Generate one ordinary
recording and one with T451's flight, rack and projectile observer.
Use the same engine, simulation inputs and commands in both arms.
Reject altered placement, timing, side, firing mode or mount list.

Start with URA0401. Check all four direct-fire mounts, including
indices 5 and 6 separately from 1 and 2. [T367](../reference/fixtures/T367/requirement.md)
links earlier projectile errors to a held takeoff pose. Check actual
action loads and selected parent chains. At launch compare selector,
aim, target, muzzle, position, direction, velocity, health and impact
where available. Identify held and fractional phases, scaled parent
XYZ and WXYZ and controller order from screened observations where
available. Separate world measurements, reconstructions and missing
inputs. Do not infer a launch from an available file or a rack label.

## Acceptance

Check all states, views, ordered entries, scheduled and stored
reports, timed events and outcomes through playback. Compare
ordinary and observed results. Report later differences separately.
Count actual observed movement, targeting and firing per ID. Report
each silent, unresolved or misdirected mount separately. A shifted
birth, swapped mount or omitted release must be detectable.

At the first reproducible ordinary live difference, isolate its
earliest operation before expanding further. Otherwise repeat for
the remaining IDs in lexical order. Stop after these ten pairs.
Keep raw reference data private. This controlled field tests the
mechanics only. It does not qualify a Neroxis match.
