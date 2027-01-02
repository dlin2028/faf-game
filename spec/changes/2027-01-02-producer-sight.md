# T804 · Isolate producer sight from its completed product

[T803](2027-01-02-land-sight.md) deployment created producers 1, 3
and 5 in order. All three targets were seen from tick 21 onward.
The first target disappeared at 115 in both arms. The contact
sample at 114 is its last. Neither script reached its end marker.
The observer and target data do not identify any damage source.
Models for the first three [known products](../reference/fixtures/T736/recipes.tsv)
were read. Other entities at IDs 2, 4 and 6 persisted after the
producer removals. An access alone cannot identify a live unit.

## Isolated diagnostic comparison

Keep both failed originals. Use a fresh ordinary and probe pair
`vision-804-isolated-a` and `vision-804-isolated-p` in
`producerSight`. Copy the T803 deployment settings, offsets 2,
6 and 12, held targets, case guards and ordered 250-beat schedule.
Change only the scenario. No change to an installation, radius,
weapon, animation or production logic is part of this test.

At each producer creation look for the corresponding completed
product. Use the producer's Spawn reference and the army-one
unit census as separate observations. Test validity before calling
getters. Require exactly one live matching product, distinct from
the producer and three targets. If a live Spawn pointer exists,
it must name the same product. Record the step before sampling
sight, after the producer creation marker on both arms. Include
producer entity, one-based observer index, product entity, product
type, a Boolean for a live matching pointer and the count of
matching census entries. For a valid match remove the product
immediately using normal scenario disposal. Check the census
again, ignoring discarded objects. Stop the thread with a diagnostic
marker on a wrong type, missing or duplicate product, pointer
conflict or failed disposal. Preserve unresolved attempts. Check
the next census before each further sample for unexpected remaining
products. Keep the producer until its scheduled removal.

Determine the binding using the T736 table. The alphabetical order
is DRLK005, XRL0002, XRL0003, XRL0004, XRL0005. They respectively
produce DRLK001, URL0309, XRL0305, URL0205 and URL0304. Never select
a product by the entity number expected on a particular run.
No product pose or animated attachment query is required.

## Comparison

Require the same observations and checks as T803 with all five
additional product markers on both arms. Compare the changed
scenario only with its corresponding native recordings. Preserve
the first difference in the earlier interrupted attempt separately.
Test the controls by replacing a product, reusing a producer ID,
adding a second census match, dropping one disposal and moving it
outside the creation tick. Verify the nominal four-unit vision
radius, loss of sight after producer removal and continuing target
availability against the recorded sight samples. Only apply credit
to the isolated stationary observation if both complete arms are
neutral and match sim-132 with every scheduled report. This test
cannot establish which entity removed the original target, or how
long a product survives in ordinary gameplay.
