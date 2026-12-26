# Desktop terrain and companions, release 1

26 December 2026. This supplement records the choices verified against the implemented independent prototype. It clarifies the [map format](../../reference/map-contract.md), [scenario contract](../../reference/scenario.md) and [Atlas design](../design.md) for the 61 local fields. It describes the specific release used for [the registry](../fields.tsv). The stock worlds and their recordings remain outside this specification.

## Reproduction inputs

Use the registry order. Read [Relay](relay.md) for rows 1 through 7 and [Atlas](atlas.md) for rows 8 through 61. Both profiles produce the height grid, marker lists and colors. [Painting](painting.md) defines the pixels. [The constants](terrain.json) give the exact ordered numbers and image names in the tables below. The only external inputs for authoring are the linked specification files. A match seed never replaces an art or layout seed.

Each field has `N` cells on each side in the X,Z plane. X increases right, Z down, Y upward. Rows start at the top. X varies fastest. All indices outside Lua start at zero. Coordinates use cells as world units. A height word represents 1/128 of a world unit.

Use IEEE 754 binary64 for intermediate calculations, in the indicated order, without fused operations. Use radians, `pi = 3.141592653589793`, and `tau = 2*pi`. `round` chooses the nearest integer, breaking ties toward positive infinity. `f32` rounds once to binary32 with ties to even. The reference arithmetic uses Node 24.24.0 on Windows x64, including ECMAScript `Math` functions and number-to-string formatting. Other math libraries can differ at rounding boundaries. Check the published file digests for exact identity.

| Notation | Meaning |
| --- | --- |
| `C(t)` | Clamp to [0,1]. |
| `L(a,b,t)` | `a + (b-a)*t`, per component for colors. |
| `S(a,b,x)` | `t*t*(3-2*t)` with `t=C((x-a)/(b-a))`. Reversed endpoints give a decreasing curve. |
| `B(x,m,w,e)` | `S(w+e,w,abs(x-m))`. |
| `byte(x)` | `round(x)` clamped to [0,255]. |
| `hypot(x,z)` | Length of the two-dimensional vector. |
| `polar(r,a)` | `(r*cos(a), r*sin(a))`. |

## Version 60 stream

Let `F` be `/maps/{id}.v0001/` with the identifier substituted. Let `P` be `F` followed by the identifier. Paths use the spelling in the registry. Each folder contains `P.scmap`, the three Lua companions and the 13 local images. Every image reference resolves inside that field's folder.

Concatenate the following records in order, without alignment or padding. Use little-endian unsigned words `U` of 32 bits, bytes `b`, unsigned 16-bit `H` and binary32 `f`. Brackets list consecutive values of the given type. `Z(text)` is UTF-8 plus one zero byte. `T(name)` is `Z(F + name + '.dds')`. `blob(data)` starts with a `U` byte count. Its data has no terminator. All record counts and indices are nonnegative. The final word of a decal encodes signed -1.

| Record | Fields |
| --- | --- |
| Signatures | `U[0x1a70614d,2,0xbeeffeed,2] f[N,N]` |
| Preview | UTF-16LE title without BOM, `H[0] U[0]` and `blob(preview)`. The preview DDS takes 262272 bytes. |
| Terrain | `U[60,N,N] f[1/128]` then `(N+1)^2` height words `H`. The first sample starts at offset `262322 + 2*t` for a title of `t` UTF-16 code units. |
| Environment | `b[0] Z(TTerrain) T(night) T(horizon) U[1] Z(<default>) T(horizon)` |
| Lighting | All 23 `f` values of `lighting` |
| Water | `b[enabled]` with 1 for on, 0 for off. Three `f` values for surface, deep and abyss in that order. Use the profile levels even when the field has no flooded vertices. |
| Water appearance | All 20 `f` values of `waterAppearance`, `T(horizon) T(depth)`, then the four `f` values of `waterScales` |
| Waves | For each pair in `waterScroll`, write the two `f` values then `T(swell)`. End with `U[0]` wave generators. |
| Contours | `U[18]`, the five hexadecimal `palette` values as `U`, then `f[0]` |
| Layers | For each of the 19 ordered `layers` pairs, write `T(name) f[scale]`. Substitute the side in cells for `N`. No count precedes this list. |
| Decals | `U[D,0,D]`, the `D` records below, then `U[0]` groups |
| Legacy sheets | `U[N,N,0]` |
| Material and water images | `blob(mask A) blob(mask B) U[1] blob(ocean)`. All three payloads include their DDS headers. |
| Water masks | Foam, flatness, bias in order, each `N*N/4` raw bytes. No length prefix or header. |
| Terrain types | `N*N` bytes of value 1 |
| Sky | `f[N/2,16,N/2,14,2*N,1.246] U[32,12]` then the eight `f` values of `skyColor` |
| Clouds | `T(mist) T(mist) U[0] T(mist) T(mist) T(mist)` then the four `f` values of `skyLight`, `T(mist) U[4]` |
| Sky detail | For `i=1,2,3,4` in order, `f[.08*i,.0032/i,-.001/i,.28/i,.07*i]` |
| End | `U[0,0]` for cartographic batches and props. End of file immediately follows. |

### Decals

Use the marker coordinates in list order within each group. The last group contains a single extra decal on Relay Plain only. `D` counts all entries, including that extra decal.

| Group | Image stem | Size `s` | Angle `a` | Center |
| --- | --- | ---: | ---: | --- |
| Mass | inlay | 5.4 | 0 | Mass marker |
| Hydrocarbon | inlay | 8.6 | pi/4 | Hydrocarbon marker |
| Homes | station | 20 | 0 | Blank Marker |
| Relay Plain crossing | inlay | 28 | 0 | (128,16,128) |

For center `(x,y,z)` set `p=s/2*cos(a)` and `q=s/2*sin(a)`. Use full precision until writing the floats. Record `i` consists of `U[i,1,2]`, `blob(UTF-8 path)`, `U[0]` for an empty second name, `f[s,s,s,x-p+q,y,z-p-q,0,a,0,420,0]` and `U[0xffffffff]`. The path includes `F` and the `.dds` suffix. Only these names use a byte count in place of the usual trailing zero.

### DDS header and mipmaps

The four embedded images have one level each. The preview side is 256. Masks A and B have side `N`. The ocean side is `N/2`. Each local file has all levels through 1 by 1. The side of each file is in `textures`. Replace `G` with 1024 for Relay or `min(2*N,1024)` for Atlas. Only `horizon.dds` has six faces.

The header has 32 words `U` including the magic. Set unspecified words to zero. Let `s` be the top side.

| Byte offset | Values in order |
| ---: | --- |
| 0 | `0x20534444,124` |
| 8 | `0x2100f` for local files, `0x100f` for embedded images |
| 12 | `s,s,4*s,0` |
| 28 | `1+log2(s)` for local files, 1 for embedded images |
| 76 | `32,0x41,0,32,0xff0000,0xff00,0xff,0xff000000` |
| 108 | `0x401008` for local files, `0x1000` for embedded images |
| 112 | `0xfe00` for the cube, 0 otherwise |

Write uncompressed BGRA bytes in row order starting at byte 128. Cube faces come in +X, -X, +Y, -Y, +Z, -Z order. Write the entire mip chain of each face before the next. Halve the side per level. Each channel is `floor((sum+2)/4)` from the corresponding 2 by 2 block in the previous level. Include alpha. Do not premultiply color.

## Companion files

The following layout fixes serialization for the [scenario profile](../../reference/scenario.md). Use UTF-8 without BOM, LF lines and one final LF. Use single-quoted strings. Escape a backslash, apostrophe or line feed with `\\`, `\'` or `\n` respectively. Use shortest ECMAScript decimal numbers. Use four spaces per indentation level. Each assignment has one space on each side of `=`. Use one space after commas inside a line. Inline tables use one interior space at each end and no trailing comma. Empty tables use `{}`. Multiline table entries end in a comma, including the last. The top-level table closes on its own line without a comma.

### Scenario

`P_scenario.lua` starts with `version = 3` then the multiline assignment to `ScenarioInfo`. Use one entry per line in this order.

| Keys | Values in order |
| --- | --- |
| `name, description, preview` | Exact title, description and empty string |
| `map_version, type, starts, size` | 1, string `skirmish`, true and inline pair `N,N` |
| `map, save, script` | Paths `P.scmap`, `P_save.lua`, `P_script.lua` |
| `reclaim, norushradius` | Inline pair 0,0 and `rush` |
| `Configurations` | Multiline table with one multiline child `standard` |

Inside `standard`, write `teams` and then `customprops`. The former is an inline array containing one inline table with `name` equal to the string `FFA` and `armies` equal to the inline string array of `ARMY_` names in slot order. The latter is an empty table.

### Save

`P_save.lua` assigns a multiline table to `Scenario`. Its first entry opens `MasterChain`, `_MASTERCHAIN_` and `Markers` as three nested tables on one line. Separate each opening brace from the following key with one space. The markers begin at eight spaces. Close the three tables together on one line at four spaces, with one space between braces. Use only one comma after the last brace.

Write starts, mass, hydrocarbon, then hints in their respective orders. Each marker key is the quoted name between square brackets. Its table has separate lines for `type` as `STRING`, `position` as `VECTOR3` of X,Y,Z, and `orientation` as `VECTOR3` of 0,0,0. Put arguments in parentheses with no padding. Starts have type `Blank Marker`. For other types, append one further line with these ordered entries.

* `Mass` and `Hydrocarbon` have `resource` as `BOOLEAN(true)`, `size` as `FLOAT(1)` or `FLOAT(3)` respectively and `amount` as `FLOAT(100)`.
* Hints have `hint` as `BOOLEAN(true)`. Path nodes append `graph` and `adjacentTo` as `STRING` on that line. Join neighboring names with one space in first-link order, without duplicates.

The second top-level entry is the multiline table `Armies`. Use a multiline table for each quoted and bracketed army key in slot order. Write these entries on separate lines.

1. `personality` and `plans` are empty strings. `color` and `faction` are 0.
2. `Economy` is inline with `mass` and `energy` both 0. `Alliances` is empty.
3. `Units` is a multiline `GROUP` table. Leave one space before the opening brace. Set `orders` and `platoon` to empty strings on separate lines. The next entry is a multiline `Units` table. Its only key is `['INITIAL']`, an inline `GROUP` table with `orders` and `platoon` empty strings and `Units` an empty table.
4. `PlatoonBuilders` is inline with `next_platoon_builder_id` the string `0` and `Builders` an empty table.

After `Armies`, write empty tables `Areas, Chains, Props, Orders, Platoons`. Finish with string fields `next_area_id, next_queue_id, next_platoon_id, next_army_id, next_group_id, next_unit_id`. Their values are 1, 1, 1, slot count plus one, 0 and 0.

### Script

`P_script.lua` has eight lines. Assign `import('/lua/sim/ScenarioUtilities.lua')` to the local variable `setup`. Leave line 2 blank. Declare `function OnPopulate()` on line 3. Call `setup.InitializeArmies()` indented once on line 4. Close with `end`. Leave line 6 blank. Declare `function OnStart(self)` on line 7 and close with `end`. The script contains no other actions.

## Check a build

Run these commands from the directory containing `spec` with Node 24. The first two use only the portable specification. The third takes the folder that contains the versioned subdirectories.

```text
node spec/atlas/desktop/inspect.mjs
node --test spec/atlas/desktop/inspect.test.mjs
node spec/atlas/desktop/inspect.mjs PATH_TO_MAPS
```

[Materials](materials.tsv) lists every separate local DDS in field order, then ascending filename. Each length and SHA-256 covers the complete file, including the header, all faces and all mip levels. Use the table to check generated output. It is unnecessary for generating the images.

The last check reads map files as data. It checks each terrain stream, verifies all four registered hashes per field and validates the local DDS names, headers, byte counts and whole-file digests. The reader never runs a scenario or opens a game. These checks concern the local release only. They cannot establish gameplay, network compatibility or rendering quality.
