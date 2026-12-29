# T248 · Water crossing

Use the [T246](../T246/method.md) recordings, pinned inputs,
unchanged registry and fresh private profiles. Reference reviewers
resolve the loaded unit models read-only. Only gameplay observations
cross into the [specification](../../../changes/2026-12-28-aircraft-impacts.md).
Collect the actor body and numeric slots in script time around
an aircraft death. Observe the sinker's creation, later warp and
attachment separately. Record the selected slot, its height,
the surface and lifetime decisions. Preserve delegation and draw
order. Match each diagnostic against its own ordinary reader.

## Measurements

[Impacts](impacts.tsv) keeps signed binary32 words in XYZ, WXYZ
order. Lua returns XYZW. The last rotation is derived from the
measured parent-local controls and observed actor orientation. Test
it against the independently observed unit forward vector. Retain
all signed components when writing model inputs. Units are world
distances. A script sample precedes completion of its numbered beat.

* A01, Kestrel Reach, entity 0050000b. Eight polls of slots 0–3.
  A physical sinking object appears at 3566. At this instant
  Y equals the water level. The next observed effect at 3570
  reads slot 2. The difference crosses the depth test and changes
  the next synchronized draw. A root-only pilot retained the
  first state difference. Correcting the selected attachment
  moved it later. A01 reference diagnostic replay agreed on
  9,267 states, 186 checks and all 5,334 registrations.
* A02, entity 00300037. Sixteen polls of slot 0. Record the
  orientation at creation before the later warp and attachment
  at tick 3493. This case exercises root orientation separately
  from the depth test. A contact is exposed to the observing
  army even when the underlying actor is hidden.

The extended aircraft review used A01 and A03–A12. Nine of
the ten additional instrumented games agreed across 91,834
reference states and 1,842 scheduled checks. A11 instrumented
attempts stopped early at 13,650, 14,508 and 16,660 states.
Do not count the partial A11 observations as a full test.
Ordinary replay comparisons include A11. Unobserved selectors
and unrelated clips confer no firing or motion coverage.
