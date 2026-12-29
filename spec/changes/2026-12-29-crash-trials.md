# T405 · Airframe contact trials

Reproduce the [S09 terrain decision](2026-12-29-air-crash.md) on
the independent T305 beach field. Use the two ID-specific
[ordered declarations](../reference/fixtures/T405/watch.tsv) and
their [screened paths](../reference/fixtures/T405/anchors.tsv).
A unit may register impact callbacks without a matching static
watch query. Neither a sampled point nor a model open proves a
notification. Keep these categories separate.

## Smallest control and variations

Generate a pair of jobs with the standard scenario seed, two seats,
the usual idle commanders, 100-tick cap and no extra units. At
script tick 5 spawn one XSA0402 in army 1 at (128,15,134) with
identity XYZW, layer Air and hold fire. Kill it immediately in
the same thread. Keep the kill order, no other orders and the
ordinary death processing. Observe the first disappearance through
99, or positive survival at 99, and a final common end marker.
The [reviewer trigger](../reference/fixtures/T405/trigger.tsv)
records Tail_Extent at 5, Left_Wing_Extent at 6 and removal at 13.

Repeat on UAA0310. Also generate paired variations for both actors
from fixed seed 405. Rotate by one, two and three quarter turns
about Y in that order. Keep X 128. Use (Y,Z) (16,134), (18,128)
and (17,140) respectively. Do not count a collision from the
elevation alone. Preserve the first jobs for a focused rerun.

## Trace and comparison

Only in the observer arm, after creation and before kill, wrap
OnAnimTerrainCollision on this actor. Record the first argument
after self as selector, the entity and body position at invocation,
then call the original once with the same arguments and return
its results. Preserve interleaved callback order. While present,
record the body in XYZ and WXYZ and read the unique ordered
parent paths at each script sample, starting immediately before
the kill. For each numeric slot record its XYZ, forward vector
and the terrain height at that point. Body XYZW from Lua becomes
WXYZ in the receipt. Per-slot forward is a projection. Use native
skin snapshots for full rotations at the consumer.

Compare common markers, the entire ordinary live stream, ordered
observer records and every scheduled check. Keep command
execution, point comparison, actual contact and removal separate.
A callback is not required for a valid run. Reject missing pose
components, nonfinite readings, undeclared selectors, swapped
watches, duplicate point rows, changed entity or wrong tick.
Do not require the candidate to match the reference for trace
admission. Attribute first unequal fields to their input and
compare repeated runs on the same recording. A position change
in a probe with a clean ordinary run is a diagnostic difference.
Keep recording tails and any unobserved branches separate.

## Attribution after different callback counts

Installed sim-94 reports four callbacks at tick 8 in the first
pilot where the reference has two at ticks 5 and 6. Preserve the
full row-order difference. Also align independently by script
tick and slot for point observations and by tick and ordinal for
callbacks. Compare removal separately. Count a missing sample
on either side once. Use aligned counts for each activation, so
a callback insertion cannot shift an unrelated slot. Give no
contact credit for two empty notification lists. Record the
first detected depth crossing and the notification separately.
Contact may occur after the visible point first passes a sampled
height. Verify observer neutrality on both sides.

## Contact coverage after the first eight pairs

On the reference only the XSA0402 nose 4 and UAA0310 attachment
14 lack notifications. Select one more pair per actor. Use the
screened initial point and terrain measurements to predict a
contact by reversing the heading at the pilot site. Set heading
2 with the original XYZ (128,15,134), keeping the airframe 0.5
above terrain. Expected starting Y is about 15.45418 on 4 and
15.20521 on 14, over terrain 16. Check with actual callbacks.
Keep the earlier heading-2 site, including the XSA0402 no-contact
control. Require the same observed layer, body, death schedule and
probe neutrality as before. Reject this site option at a different
heading. Do not classify a measured crossing as a notification.

## Clearance, persistence and scope

The [shore field](../reference/fixtures/T348/method.md) has a
water plane at Y 12. Keep signed ground clearance for diagnostics.
For the first sampled submersion of a declared point, subtract
the higher of 12 and ground from Y in binary32. A point at zero
remains outside. Report that negative sample independently of any
callback. For example [UAA0310](../reference/fixtures/T405/contacts.tsv)
slot 24 at tick 17 in heading 3 has Y 12.544244766235352 above
ground 10.811378479003906. Its measured surface clearance is
0.5442447662353516. The observation preceding the callback can
still be above water.

Compare height and clearance using aligned slot Y and ground
observations. A change only to a forward component affects point
agreement and leaves the height result intact. An absent sample
counts against both comparisons. Keep the ordered markers as the
authority on event order. If only one side disappears, credit a
differing disappearance in either direction. Two survivors give no
positive removal evidence. Reject any callback after the final
survival or removal marker.
