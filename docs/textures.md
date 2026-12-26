# Independently drawn desktop textures

The texture provider draws interface controls, pointers and world materials for the pinned Windows client. It reads the frozen `texture-dimensions.tsv` and the selected supplemental texture tables under `spec/reference/fixtures`. Node 24 generates every image offline. No font, palette, original image, source installation or published design file enters the generator.

## Sources and scope

The reference table supplies virtual names, dimensions, level counts, encodings and access categories. The game and the retained packages use these names when they request a file. The desktop interface uses the dimensions for layout, clipping, hit masks and texture allocation. The emitter writes all source dimensions including non-square and partial-block levels. The synchronous generator in `generators/textures.mjs` yields one path and one DDS Buffer per row.

Call `textures(reference, ['D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10'])` for the expanded desktop inventory. The optional second argument is a strictly increasing list of approved fixture identifiers. Omit the argument for the original 3,046 paths. Pass the same list to `textureInventory(reference, ids)` to get a Map keyed by virtual path. Each value has `path`, basename `name` without its extension, `role`, `w`, `h`, `levels`, `format` and the relative `source` of the dimensions. Record the ordered list and generator version when reproducing a build.

For each identifier, the reader applies `textures-promotions.tsv` to known paths and adds `textures-extra.tsv` in file order. A promotion changes only the role. Duplicate additions and invalid promotions fail. Each identifier requires both files. The package uses the ordered `textureSets` list in `tools/runtime.mjs`. The tests check that the inventory covers the recorded requests.

| Cumulative scope | New paths | Promotions | Data access | Existence only | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Frozen | 3,046 | 0 | 822 | 2,224 | 3,046 |
| D04 | 304 | 434 | 1,447 | 1,903 | 3,350 |
| D05 | 14 | 3 | 1,464 | 1,900 | 3,364 |
| D06 | 80 | 8 | 1,552 | 1,892 | 3,444 |
| D07 | 56 | 36 | 1,644 | 1,856 | 3,500 |
| D08 | 19 | 0 | 1,663 | 1,856 | 3,519 |
| D09 | 10 | 0 | 1,673 | 1,856 | 3,529 |
| D10 | 6 | 1 | 1,680 | 1,855 | 3,535 |

The following counts cover every selected table through D10. The [inventory](../spec/inventory/README.md) describes how each seat and capture contributes to this set.

| Path family | Data access | Existence only | Total |
| --- | ---: | ---: | ---: |
| Interface, excluding cursors | 1,098 | 247 | 1,345 |
| Cursors | 205 | 0 | 205 |
| Other textures | 127 | 0 | 127 |
| Effects | 18 | 12 | 30 |
| Environment | 131 | 246 | 377 |
| Meshes | 28 | 36 | 64 |
| Projectiles | 0 | 81 | 81 |
| Units | 73 | 1,233 | 1,306 |
| Total | 1,680 | 1,855 | 3,535 |

The generator cannot predict later script requests, new campaigns, alternate interface layouts or a different provider order. The selected packages keep their own icons, materials, effects, fonts and other files wherever they win a lookup.

## Drawings and materials

The drawing code uses scanline polygons, round strokes, rings, gradients and layered procedural noise. Small controls use supersampling. Buttons have chamfered dark steel rims and ivory symbols. Green marks recovery, cyan marks movement, coral marks fire orders and amber marks active controls. Disabled controls dim the symbol and bevel. Action pointers, world waypoints and order buttons share drawings. The loading illustrations depict a coastal launch site at sunset and a ringed planet over an industrial city. Each faction has its own scene or color and composition variant.

The Windows cursor planes use 32 by 32 BGRA with one mip level, 128 bytes per row and straight alpha. Each animation has a fixed center or tip. The handoff supplies no script hotspot coordinates. The selection pointer aims at the upper left. Resize pointers and order reticles aim at the center. A native session must check these assumptions against the actual clicks.

| Atlas area | Intended sample |
| --- | --- |
| Upper left | Neutral plate with team paint |
| Upper right | Ceramic panel with a serial marking and stripe |
| Lower left | Graphite vent |
| Lower right | Illuminated optics |

The model and texture generators agree on these four UV areas, with V increasing down the image. Armor and terrain material designs use a working grid of at most 256 pixels per side. The DDS encoder expands that grid to the required dimensions and filters lower mip levels. This preserves a crisp, graphic style while limiting the number of independent details on large surfaces.

The D05 construction apron has a full-resolution albedo and matching normal map. Both derive from the same chamfered concrete tiles, drainage grilles, perimeter lights and lane markings. The outer shadow falls to zero before the image boundary.

D06 adds seven effect textures, nine ground marks or relief maps and 64 particle textures. The discharge, plume and crater drawings use shared fields for related channels. A warm rim and radial streaks distinguish blast marks from persistent resource markers. Color ramps specify a bright onset, sustained hue and cooling tail. The particle drawings include fine rings, smoke, sparks, fire, drifting fragments and tapered beams.

The D06 header data does not reveal animation coordinates or emitter timing. Tall particle textures use a vertical sequence of square frames with transparent margins. For example, a 32 by 512 sheet has 16 frames. The ramp drawings assume the client samples lifetime along the horizontal axis. Native trials must confirm these choices. The six D06 interface promotions retain the existing control designs.

D07 adds three factory aprons with paired relief maps. Aeon uses concentric collars and arched intakes, Cybran uses recessed vents on a chamfered square and Seraphim uses eight scalloped shells. Each apron has illuminated edges and two guide lanes. The two tank impressions use slanted bars or broken chevrons with feathered edges. The design assumes tracks run along V with untouched ground between them.

The [factory order markers](../spec/changes/2026-12-24-markers.md) and [move indicator](../spec/changes/2026-12-26-move.md) use the full texture on both sides. The crosshair and move arrow lie above the ground with the top of the image toward negative Z. The crosshair has a clear center and four outlined ticks. A dark upright badge carries the ivory and amber rally pennant. The separate `flag02d` cloth hangs on a mast. The mast samples the dark teal field and the cap samples the ivory stripe along the left edge. Both upright symbols put V=0 at the top, toward positive Y. A native view must confirm the displayed orientation and placement.

Three construction highlights and sixteen particle maps provide colored bands, vapor, debris, a beam, spiral discharges and lifetime ramps. The final blend depends on the active shader.

The eight additional interface controls use the existing skin palettes and button states. They cover three avatar crests, three collapse arrows and two red health bars. All nine promoted interface paths keep their earlier designs. The nineteen new unit maps use the same UV quadrants as the larger models, including the small scout and engineer plates.

The public engine interface in `src/moho/render/lights/LightMeshEmission.h` documents metal, roughness, glow and team coverage in the red, green, blue and alpha channels of the specular texture. Seraphim units instead read coverage from albedo alpha. The provider places the tangent-space horizontal component in red and alpha and the vertical component in green on unit normals. The final appearance depends on the active shader. Some units, particularly Cybran models, lack a specular path in the handoff. A retained material can use different UVs. The generator leaves unobserved paths absent.

## Checks

Run `node --test tests/textures.test.mjs tests/models.test.mjs` from the repository root. The tests use `spec/reference` by default. For an isolated working directory, set `FAF_REFERENCE` to the absolute reference directory.

The DDS reader checks the expanded 3,535 paths, all six encodings, level sizes, masks, pointer transparency, command hit areas, visible state differences and representative material samples. The D06 checks cover scorch centers, normal channels, ramp colors, the visible area of each particle cell, transparent cell boundaries and disabled controls. The D07 checks cover paired tarmac masks, track channels, marker openings, construction highlights, ramp colors and avatar contrast. Negative controls damage the alpha mask and truncate a mip chain.

The two tests check the eight D04 and D07 seat logs against the model and texture inventories. The SCM reader checks marker bounds, normals, winding and texture coordinates. It verifies that each side covers the full square and that the top of each symbol maps to V=0.

The local inspection used a separate DDS reader to check the rasterized buttons, cursor shapes, unit plates, loading illustrations, composited panel edges, smoke strips, discharge masks and particle ramps. Authorized frames of the new desktop guided the top bar insets, smaller resource icons, filter trim and construction tabs. No captured pixels entered the generated files. These checks cannot establish input accuracy, final font alignment, full renderer coverage or visual behavior with other providers.

The sim-20 manifest lists 3,535 DDS files outside map folders, totaling 851,798,599 bytes and 3,529 distinct byte sequences. These files belong to the generated provider. The 61 scenario folders carry separate map images. Run the [independent resource check](../spec/inventory/check-generated.md) to confirm the inventory and image structure of an installation.

At D07, two Node 24 processes produced identical paths, lengths and SHA-256 identities. That earlier set of 3,500 DDS files totaled 851,696,919 bytes. All 3,444 D06 files retained their lengths and SHA-256 identities. All 56 D07 additions had distinct content. The four skins share a question mark drawing. Two pairs of small center tiles encoded identically after block compression. The pressed attack button appears under the aliases `attack_btn_down.dds` and `attack_btn_down .dds`. All 205 pointer files differ.
