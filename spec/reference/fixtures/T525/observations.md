# T525 · What both readers used

The [case recipe](README.md) reproduces all seven [field files](files.tsv).
The [section boundaries](sections.tsv) partition the 14,410,721 byte
SCMAP. Revision 56 uses 16-bit heights at 1/128 and water levels
25, 20 and 3. All 552,960 cells of [type 0](terrain.tsv) are padding.
Do not discard them. The 495,616 playable cells use four other types.
This map selects AREA_1 after army initialization. The four starts
use ARMY_1 through ARMY_4 in order. Preserve the extra army identifiers
ARMY_17 and NEUTRAL_CIVILIAN and the negotiated civilian policy.

[Starts and resource coordinates](markers.tsv) are in save order in
world units. Keep the [other markers](marker-hints.tsv) separate.
Deposit headings also depend on the simulation's random draws.
Save order alone cannot establish the order of those draws.

The [21 prop bindings](props.tsv) include nine placed types, six
possible children, two deposits and four marker types. All 4,348
placements retain their native three rotation rows and XYZ. Use the
89 ordered [child slots](../../../v2/data/tree-extensions.tsv) of the
four tree groups with the [child frames](../T222/child-roots.tsv).
All 41 declared models are available. These tables describe static
data. The time-dependent poses in T222 have their own test scope.

## Two private controls

The [first four profiles](b01-readers.tsv) and [second four](b02-readers.tsv)
are the T526 desktop reference controls with two writers per game
and both diagnostic readers per writer. All [first](b01-reads.tsv)
and [second](b02-reads.tsv) access tables use one-based first-data
line numbers. These are separate from simulation ticks. In each
recording both readers agree on operations over 195 paths. Of these,
77 supply data, 38 only receive metadata queries and 80 are unobserved.
The static T525 columns in the inventory predate these runs.

The readers open the SCMAP and map the save and script. The scenario
is not read as a separate file in these traces. Keep it for ordinary
startup. Fourteen models supply data, including all nine placed types,
both deposits and three RedTree children. The children's first read
order is 1,3,2 on the first game and 1,2,3 on the second. Compare
order within each recording. No DDS payload read appears here.

## Desktop

Join [layers](layers.tsv), [textures](textures.tsv) and
[terrain effects](terrain-effects.tsv) by lowercase virtual path.
Of the 39 unprovided names, the Player preflight issued
[57 fallback requests](b01-fallbacks.tsv) on 38 names. One tree
albedo and the 14 absent [particle textures](terrain-textures.tsv)
lack such an observation. The nine existing [alpha differences](alpha-differences.tsv)
measure categories only. The shared HorizonLookup decode warning is
a separate issue. Use independently designed textures.

The earlier bare sim-110 installation lacks this generated field.
The diagnostic readers used the pre-existing vault and an independent
field provider. Neither run demonstrates service delivery or an
authenticated lobby game.
