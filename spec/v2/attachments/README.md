# Simulation attachments · V2.2

Use the [simulation contract](../README.md), [measurement rules](../../changes/2026-12-28-simulation-attachments.md)
and [consumer list](consumers.tsv). The 41 groups include conditional
uses even where no live sample has diverged. The inventory describes
the reference. No original asset, script or diagnostic process is
a dependency of the installer.

## T252 · Consumers

Retain the caller, argument position, selector type, case and order.
Apply the method's own rule to numeric, omitted and nil requests.
For a skeleton of N slots, strict indices run from zero through
N−1. A unit's extended −2 reads the pending origin. Its −1 applies
half SizeY on local Y. Neither selects the root. Keep permissive
validation and callback operations separate.

Use the current model after each layer, upgrade or cargo change.
Check both rider and seat, pending and published pose, tool and
work target, aim, tracking, impact and projectile birth separately.
Apply the same controls to damage and water tests. A draw from
1..N followed by subtraction of one is distinct from a draw on a
filtered list. Track the wreck's count on wreck smoke, the current
victim on repeat stun and the actual sinking unit on water effects.
Preserve the timing and order of all branches that can advance the
synchronized stream. A potential consumer establishes no actual draw.

## T253 · Model and lookup keys

The [roster](roster.tsv) follows registration order for all 675 IDs.
Use each ID's provider, path, root, scale and binding evidence.
Keep the 25 preset aliases, seven external factories using ZXA0002
and 37 helpers using the registered nil mesh at scale zero. Choose
the first present detail of the registered primary after resolving
explicit paths and references. Use the UEC1101 candidate only on
failure of the registered primary details and with the fallback
registered. Preserve seven unresolved cases and their reasons.
A model read for a shared path cannot resolve each alias.

* [Controls](controls.tsv) use the first roster ID with the same
  model and scale bits as their key. Order by zero-based slot.
  Parent −1 is the owner frame. XYZ is local in model units.
  Scale each component once with binary32 rounding. WXYZ follows
  unscaled. Keep signed zero. A dash withholds a name without
  implying a negative test. Follow parents before children.
* [Bindings](bindings.tsv) keep requirements per ID including
  conditional and unresolved uses. [Queries](queries.tsv) use the
  first ID for a model regardless of scale. Expand each numeric
  list and inclusive double-dot range in place. The value `same`
  keeps the input index. Check each possible scale independently.
  A fixture overlap does not show that a particular actor made
  that call. These grouped checks preserve no multiplicity or
  temporal order. Use the [ordered weapon declarations](../weapons/declarations.tsv)
  for weapon, rack and muzzle order. [Additional exits](supplement.tsv)
  have static evidence only.
* Sort the name index by unsigned bytes then ascending slot, shorter
  prefixes first. All screened names are ASCII. Search the half-open
  interval [0,N) at the floor of its midpoint, returning immediately
  on equality. For a smaller selector set the upper bound to that
  midpoint. Otherwise advance the lower bound past the midpoint.
  The [T264 search](../../reference/fixtures/T264/duplicates.tsv)
  visits ranks 5, 2 and 1 on UEL0307. AttachPoint resolves to 9
  while 8 remains reachable numerically. UEA0001 misses AttachPoint
  even with a differently cased candidate.

## T254 · Dynamic use

[Actions](actions.tsv) distinguish the declared role and the read
history of a path from active animation. Shared model and action
pairs have one group. Keep the three [unresolved drop requests](issues.tsv)
separate. Never infer binding from a duration or load alone.

[Channels](channels.tsv) gives each numeric slot in each group.
Bind by each side's own case-sensitive control name. Separate an
unbound slot, a binding at rest, a fixed offset and motion. For a
signed comparison, take seven local binary32 words XYZ WXYZ, each
little endian, in frame order without a header. Compare SHA-256
alongside frame count and duration bits. Check the local frame,
parent and lookup independently. For a mixed retained/generated
pair use the [sim-86](mixed.tsv), [sim-87](mixed-87.tsv),
[sim-88](mixed-88.tsv) and [sim-89](mixed-89.tsv)
comparisons. Reuse each result only with the same generated
action hash or corresponding generated slot name digest. Report
an unobserved change unless the new binding can be checked. Validate retained [packages](providers.tsv) first.

Digests can detect a mismatch. Use the measured signed values
for implementation. Keep [aim masks](masks.tsv), clock, signed
travel, interpolation, relative transform, priority, pause,
transition and world accumulation in the order specified by the
[controller rules](../README.md#actions). Check the actual event
stage, its preceding and following reads and ordinary replay.
A constant key can change rotation through relative composition.
A slot with no key still inherits the preceding controllers and
its parent's motion. Keep driver and visual roles separate.

## Current reads

The default audit adds [T359](../../reference/fixtures/T359/observed.md)
to T254. Count 333 distinct observed action paths, including 60 first
seen in later trials. Attribute a shared read to its path alone when
the controller is unknown. In particular the two declarations of
UAB3202's open action do not establish which model activated it.
Use the path flag for dependency coverage and the attributed group
for controller coverage. The [mixed-92 table](mixed-92.tsv) validates
126 additional binding comparisons against their generated digest.
Keep earlier mixed tables for earlier providers.

To repeat the original read set in a module, pass
`{readScope:'T254'}` as the second argument to `audit`. This changes
the read evidence used for classification, leaving the measured kit
and comparisons intact. The full T360 campaign is a separate test of
the frozen T359 observation set.

## Reproduction

```powershell
node spec/v2/attachments.mjs out/sim-92
node spec/v2/attachments.mjs out/sim-89
node spec/v2/attachments.mjs out/sim-89 --causes
node spec/v2/attachments.mjs out/sim-89 --requests
node spec/v2/attachments.mjs out/sim-89 --actions
```

First verify the edition with its ordinary installation checker.
Compare every path and group dependent failures at the first
unequal ancestor. Count direct parent and local differences
separately, including paths masked by a parent difference. Keep
missing resources, intentional absences, binding, inherited motion
and special requests separate. Counts of structural differences
do not measure failures in play. See the [evidence index](../evidence.md)
for coverage and outstanding observations.
