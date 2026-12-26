# Desktop requirements for the existing FAF lobby

The Windows x64 client can keep its existing UI, renderer, and FAF 3840 rules. Supply independently authored data at the virtual paths those components request. **Start with the cursor and UI textures.** The private D01 desktop trace attributes every main effect to FAF. The D02 trial with only FAF and the reference maps failed at cursor initialization before a simulation tick.

This appendix describes the desktop target at [engine revision 3478e16](https://github.com/Draiget/scfa-re/tree/3478e1617c8d20e97d5ec1789c58b70ebf759406/src). Unqualified source references start under `src/moho/`. The findings do not establish a complete replacement, a successful lobby session, or permission to distribute dependencies.

## Evidence and its limits

* The [D01 access table](fixtures/D01/access.tsv) records installation dependencies for an instrumented desktop run with full mounts, FAF 3840, Direct3D 12, and no ray tracing. The observer used `/map SCMP_012 /exitattick 85 /nosound /windowed 1024 768` and reported exit code 0 at tick 85. This skips interactive map selection and the host lobby.
* The [D01 effect providers](fixtures/D01/shaders.tsv) identify the origin of the compiled effects and engine extras. The table reports paths inside each provider. Prefix the `scfa` rows with `/scfa` when resolving them through the virtual file system.
* D02 retained the nine FAF mounts and the reference maps. It removed the other installation directories and archives together. The observer recorded a failure at `WindowsCursor.cpp` line 218 in `ShowCursor`, with no tick or replay. This isolates the first observed stop. The trial does not identify a single missing filename.
* D03 restored only `textures.scd` to the D02 mounts. With `/map SCMP_012 /exitattick 35 /windowed 1024 768 /nosound /notelemetry /nobugreport /nosteam`, the desktop reached tick 35, recorded a replay, and exited with code 0. This is a private comparison. It does not isolate the cursor files within that archive or verify visual quality, equivalent simulation, or an authored map.

## Mounts and launch

1. Use a fresh Windows test profile with no previous installs, fetched maps, pending updates, redirected user directories, or preferences. Keep the engine's runtime libraries and companion files fixed. Record their versions and the selected renderer. Use a fresh writable cache, working directory, and log for each trial.
2. Supply an absolute physical path to an independently authored initialization file. Its state receives `LaunchDir` and `InitFileDir`. Set `path` to a dense one-based array. Every record has a physical `dir` string and virtual `mountpoint` string. Use explicit absolute directories or ZIP-compatible archive paths. Set `hook` to a sequence containing `/schook` and `protocols` to an empty table for the offline comparison.
3. Mount the nine pinned FAF archives at `/` in this order. Their basenames are `effects.nx2`, `env.nx2`, `etc.nx2`, `loc.nx2`, `lua.nx2`, `meshes.nx2`, `projectiles.nx2`, `textures.nx2`, and `units.nx2`. Then mount the authored replacement root at `/`. Physical `<root>\maps\SCMP_012\SCMP_012.scmap` would serve `/maps/scmp_012/scmp_012.scmap`. Keep the original installation inaccessible.
4. Run a fresh process per route. The following proposed diagnostic selects D3D12 explicitly. Replace the example paths and pick an unused preferences basename. The client can fall back to D3D9 if D3D12 setup fails. Check the actual backend.

```text
main_x64.exe /init "C:\Trial\mount.lua" /d3d12 /windowed 1024 768 /nosound /nomovie /notelemetry /nobugreport /nosteam /prefs Trial01.prefs /cachedir "C:\Trial\Cache01" /log "C:\Trial\Desktop01.log"
```

| Route | Additional arguments | Success condition |
| --- | --- | --- |
| Front end | None | Create a profile if prompted. Open the local skirmish lobby through the existing UI. |
| Direct session | `/map SCMP_012 /exitattick 85` | Reach an active world and the requested tick. Use an authored map token for other maps. |
| Host entry | `/hostgame <protocol> <port> <player> <game-name> <map>` | `StartHostLobbyUI` receives a numeric port and resolved scenario. Use the protocol expected by the retained lobby in an authorized local test. |
| Join entry | `/joingame <protocol> <endpoint> <player>` | `StartJoinLobbyUI` receives three strings. Confirm a second client can join, change seat, and launch. |
| Replay display | `/replay <local-recording>` | Verify the in-game viewer, fog, zoom, selection, and the ending. |

Choose one route per invocation. `/scenario` and `/map` resolve a bare token to `/maps/<token>/<token>_scenario.lua`. A token containing a slash or backslash passes through. `/noearlysession` delays direct map or replay loading until first-frame dispatch. It helps separate concurrent loading from UI failures. Neither route exercises the interactive lobby. Legacy `/gpgnet` needs an external peer. A signed launcher handoff has separate prerequisites.

The desktop prepends its company and product folder under local application data to `/prefs`, even for absolute text. Absent or unsuitable preferences can cause a read of `../Installed.Prefs` relative to the launch directory. `/cachedir` redirects the app cache. Newer renderers also support `SCFA_SHADER_CACHE_DIR`. These switches do not isolate the process. Keep network access disabled for offline trials and check for staged files.

`/replaykeyframes` diverts the executable into the runner when available. Its `--disk-trace`, `--bot-obs`, and `--blueprint-order` options do not trace the normal desktop. The native desktop dispatcher has no `/skirmish`, `/nolauncher`, `/norender`, or `/noshaders` route. A Lua module can inspect arguments separately. A silently ignored argument gives no evidence of a change.

See `app/WinMain.cpp`, `app/OutsideLaunch.h`, `app/CScApp.cpp` under `InitializeSessionFromCommandLine`, `app/StartupClientHelpers.cpp` under `StartCommandLineSession`, `misc/StartupHelpers.cpp` under `USER_LoadPreferences`, `USER_GetAppCacheDir`, and `FindMapScenario`, and `src/headless/HeadlessMain.cpp`.

## What loads first

| When | Consumer and contract | Failure to check |
| --- | --- | --- |
| Before mounting | `misc/StartupHelpers.cpp` resolves the init file, checks staged updates, and runs the data-path script. A relative init path can fall back to a sibling `bin`. | Check the actual init path and mounted sources. Invalid archives can leave paths unresolved. |
| After configured mounts | `AppendEngineHookFolder` selects the engine's `/scfa` data. A release with embedded data uses it even with local companions present. A development build with an adjacent `scfa` folder uses that folder and mounts `scfa-ui.nx2` before it when present. | An engine hook can append behavior to a script with a matching path. Keep these providers separate from authored data. |
| File lookup | `CreateEngineFileSystem` applies eligible `scfa-lua.nx2` substitutions for matching base digests under `/lua/ui/` and `/lua/keymap/`. `sim/CVFSImpl.cpp` confines and lowercases paths. `FindFile` checks valid explicit replacements before the first matching mount with that file. Enumeration sorts and deduplicates paths across mounts. | `/nofaflua` disables companion substitutions only. It leaves the nine packages and hook directories in place. Enumeration alone does not identify the winner. |
| Inside `CScApp::Init` | The app mounts fetched maps, reads preferences, starts sound if enabled, and invokes `/lua/userInit.lua`. That script establishes language and the module loader before options and key mappings. Profile selection follows. Device preparation and early map loading can overlap later work. | A failed bootstrap can leave the native import stub returning a boolean instead of a module table. Inspect the first script error. |
| Fonts, keys, device | `REN_Init` registers fonts. `UI_Init` creates the manager. `ui/UiKeyMapping.cpp` reads `keyNames` and `GetKeyMappings()` from `/lua/keymap/keyNames.lua` and `/lua/keymap/keymapper.lua`. Device creation initializes resources. The client applies options and finishes sound setup. | A window without controls proves neither an active UI nor a running match. |
| Entering a screen | `ui/IUIManager.cpp` rebinds the state. `ui/CUIManager.cpp` creates root frames and invokes `SetupUI()` through `ui/UiMisc.cpp`. The dispatcher uses `/lua/ui/uimain.lua` entry points. | Failure to create a root frame or start the main UI script is fatal. A later entry point can return without a working screen. |
| Selected route | Default preferences lead to `StartFrontEndUI()`. Movies or a changed preference can invoke `StartSplashScreen()`. A direct map imports `/lua/SinglePlayerLaunch.lua` and calls `StartCommandLineSession(scenario, false)`. A running game enters `StartGameUI()`. | A failed direct launch can return to the front end. Require the requested map and an active tick. |

## The first cursor

`ui/CMauiCursor.cpp` creates a visible cursor with a pending update, zero hotspots, and empty current and default textures. The UI passes a filename and integer hotspot coordinates to the cursor setters. Both request a device texture with fallback **disabled**. Setting the default also updates the current texture if it still refers to the previous default.

During the UI tick, `CUIManager` calls `MAUI_UpdateCursor`. If the cursor needs an update, the function calls `SetCursor` only with a non-null texture. It calls `ShowCursor` even if it skipped `SetCursor`. On D3D12, the shared Windows backend throws if no icon has been installed. Asking it to hide an uninitialized icon also fails. A missing first texture explains the D02 symptom. A later failed lookup can leave an earlier icon visible.

Provide a usable first pointer before the first update. Use a **32 × 32 uncompressed 32-bit DDS with alpha** for each requested pointer and frame. BGRA bytes with the conventional A8R8G8B8 masks are a suitable starting format. Keep all hotspot coordinates inside the canvas. The Windows path reads 32 rows of 32 pixel words directly from the locked top level using its pitch. It flips the rows for the Windows bitmap and can swap the red and blue channels. A tiny solid texture or block-compressed byte array is unsuitable here.

D01 has 186 installation paths under `/textures/ui/common/game/cursors/` with data access. Their names include both `attack-01.dds` through `attack-11.dds` and the distinct `attack01.dds` through `attack08.dds`. Keep the punctuation and number padding. The sorted table cannot identify which pointer came first. Exercise ordinary pointing, dragging, valid and invalid orders, and return to the default. Verify that the visible pointer tip hits the intended control and world location.

Sources include `ui/CMauiCursor.cpp`, `ui/CUIManager.cpp`, `render/d3d/CD3DDevice.cpp`, `src/scfa/gal/backends/d3d12/DeviceD3D12.cpp`, and `src/scfa/gal/backends/common/WindowsCursor.cpp` under `BuildCursorIcon`, `SetCursor`, and `ShowCursor`.

## UI files and layout

Use [the D01 paths](fixtures/D01/access.tsv) as lookup keys. The columns `stat`, `map`, `read`, and `open` describe metadata, memory mapping, reading, and opening. A metadata-only result can control which image a script selects. A missing lookup is not reliably recorded. Compare both positive and negative lookups in a private validation run.

D01 includes 1,034 distinct installation paths under `/textures/ui/`. Of those, 530 had at least one map, read, or open event. The other 504 had only metadata events. To reproduce the split, filter by that prefix, group by virtual path, and test whether the three data columns sum above zero. These counts exclude FAF, engine data, and memory-only images. They do not establish how many replacements a lobby needs.

| Interface | Required behavior |
| --- | --- |
| Bitmap | The `SetNewTexture` binding accepts a path or one-based sequence and an optional numeric border, default 1. The first image sets `BitmapWidth` and `BitmapHeight`. Keep animation frames the same size. `SetUV` selects a source rectangle. Tiling divides the displayed width and height by the source dimensions. |
| On-disk bitmap | The client resolves the path through the resource manager and decodes the image with the active device. Cache identity includes the requested name and border. For ordinary UI art, a DDS with DXT5 blocks can store level zero in `16 × ceil(width/4) × ceil(height/4)` bytes of blocks. Preserve the logical width and height even for a partial edge block. Cursors use a separate path. |
| Missing image | A failed bitmap lookup can produce a solid `0xFFAAAA00` image of **2 × 2** pixels. That changes layout. Invalid bytes can instead fail decoding. World resources with fallback enabled can try `/textures/engine/b_fails_to_load.dds`. |
| Border | Native `SetNewTextures` takes vertical, horizontal, upper-left, upper-right, lower-left, and lower-right paths. Each can be nil. `BorderWidth` comes from the vertical image width. `BorderHeight` comes from the horizontal image height. Script-built borders can require additional pieces. |
| Controls | `Left`, `Right`, `Top`, `Bottom`, `Width`, `Height`, and `Depth` are lazy values. Changing an image's canvas can move neighboring controls and their hit regions. Keep consistent logical sizes across button states. |
| Text | The client recursively enumerates `*.ttf` in `/fonts` and `/scfa/fonts` and registers font data in memory. Measure `TextAdvance`, `FontAscent`, `FontDescent`, and `FontExternalLeading` after font load. Engine UI faces can use an Arial-based line box. D01's 14 installation font reads reflect enumeration. They do not prove each face was used. Use available system faces or fonts with appropriate permissions. Check clipping, wrapping, and missing glyphs. |

The D3D9 decoder documents a lobby slot with a 792 × 21 canvas. Its block storage covers 792 × 24. A header height of 24 would add three pixels to each row. This is a native regression example. It gives no filename or universal slot size. D01 does not record individual image sizes.

Other observed naming conventions help distinguish controls with similar roles.

* Under `/textures/ui/common/game/orders/`, the `attack_btn` basename has `_up`, `_down`, `_over`, and `_dis` variants. Some states also have `_sel` before `.dds`. One metadata-only alias has a space before the extension. Keep exact paths. Avoid inferring every combination for every action.
* The `uef` and `cybran` skin directories each contain `game/mini-map-brd/mini-map_brd_` followed by `ul`, `horz_um`, `ur`, `vert_l`, `m`, `vert_r`, `ll`, `lm`, or `lr`, then `.dds`. Match adjacent edge thicknesses and corner dimensions. The observed skins do not exhaust selectable skins.
* For a nonempty relative `StrategicIconName`, `entity/REntityBlueprint.cpp` requests `/textures/ui/common/game/strategicicons/<name>` with `_rest.dds`, `_selected.dds`, `_over.dds`, and `_selectedover.dds`. It uses border 0. An absolute name bypasses this expansion. Underlays use the rest variant. Some projectile consumers use a direct path. Check the provider before generating an icon.

The [native path table](native-paths.tsv) includes optional rendering, editor, debug, and save paths. Each row gives a lowercase literal and a source location. A literal proves a code reference only. Map and blueprint fields, computed names, UI imports, translated text, and memory images need separate coverage.

See `ui/CMauiBitmap.cpp`, `ui/CMauiControl.cpp`, `ui/CMauiBorder.cpp`, `ui/CMauiText.cpp`, `render/textures/CD3DFileBatchTexture.cpp`, `render/textures/CD3DSolidBatchTexture.cpp`, `render/d3d/CD3DDeviceResources.cpp`, `render/d3d/CD3DDevice.cpp`, `render/d3d/CD3DFont.cpp`, and `src/scfa/gal/backends/d3d9/DeviceD3D9.cpp` under `GetTexture2D`.

## Effect files and renderer interface

D01 mapped eleven files under `/effects/` from `effects.nx2`. Their stems are `cartographic`, `frame`, `mesh`, `particle`, `primbatcher`, `range`, `sky`, `terrain`, `ui`, `vision`, and `water2`. Each ends in `.fx`. The same archive supplied `d3d10states.compat`. The engine supplied `/scfa/effects/pipelines-d3d12.txt`, `/scfa/effects/pipelines-vulkan.txt`, and `/scfa/effects/water_hd.fx`. Mapping both pipeline lists does not indicate that two renderers ran. **The replacement root needs no duplicate effect for this configuration.**

`CD3DDeviceResources::DevResInitResources` recursively enumerates `/effects/*.fx` and resolves each returned path. An empty list or a final load failure for any entry is fatal. A rarely used extra file can prevent the first frame. `CD3DEffect::InitEffectFromFile` uses the physical basename without the extension as the effect name. Keep stems unique. The device compares them exactly.

The loader prepends the selected state file's bytes without inserting a separator. D3D9 looks up `/effects/d3d9states.compat`. D3D10 and the modern dialect use `/effects/d3d10states.compat`. D01 establishes only the latter. Verify the D3D9 provider before relying on fallback. D3D9 also checks for `d3dx9_43.dll`. A successful D3D12 device setup cannot prove every later pipeline compiles. Optional engine extensions can retry without a patch. Keep original base technique names available even when an extension fails. Test cold caches because the compiled effect cache compares timestamps against the individual effect.

The [effect binding table](effect-bindings.tsv) lists native base selectors, aliases, generated particle name components, and parameter names. Source fields are relative to `src/moho/`. Each `#` precedes a line number. A vertical bar separates multiple locations. Names keep case. The table excludes optional injected passes and their additional parameters. Native code does not establish which arbitrary script, map, or material strings will be requested.

* `direct` denotes a lookup on the underlying effect. D3D9 throws for an unknown name. `selector` passes through the engine's technique selection. Missing effects can leave the current effect null and draw code dereferences it. A `guarded` registration uses `ShaderVar`. Its `Exists()` can catch an unavailable variable and skip the upload. The picture can still be wrong.
* `payload` describes the data written by the native caller. `word32` is a four-byte flag. `registration` means the registration alone does not establish an upload shape. A texture may be a render target, cube, or 2D map. Match the actual consumer and format. A dash marks a non-variable entry.
* An `alias` maps a legacy mesh name to its target. An empty name resolves to `Unit`. Other names without a remap remain unchanged. A blueprint-selected material can therefore extend the list. The client compiles `ui.fx` by enumeration. The inspected native MAUI draw calls select `primbatcher`. No separate `ui` selector is inferred.
* A technique with its requested name and no `abstractTechnique` annotation covers all three fidelity levels. A distinct implementation can provide a string `abstractTechnique` and integer `fidelity` of 0, 1, or 2. Avoid duplicate levels. For a missing level, the lookup orders are 0/1/2, 1/0/2, and 2/1/0, respectively. Direct underlying lookups require the concrete name. Supply at least one valid drawing pass for every selected technique.

The [D3D9 vertex input table](vertex-inputs.tsv) describes stream, byte offset, semantic, and encoded type by format token. Its lines refer to `src/scfa/gal/backends/d3d9/D3D9Private.h`. Token 23 has no declared attributes. Modern backends can choose additional packed formats. Use data from the active device when checking those backends.

| Consumer | Format tokens and functional requirements |
| --- | --- |
| UI and overlays | `primbatcher` format 6 supplies float3 position, packed color, and float2 UV. The ordinary screen pass selects `TAlphaBlendLinearSampleNoDepth`. Transform with `CompositeMatrix`, which contains view times projection. Sample the bound `Texture1` atlas using the supplied UVs. Respect vertex tint and `AlphaMultiplier`. Use linear sampling, alpha compositing, and no depth test for this pass. `TAlphaBlendLinearSample` also draws world selection brackets. |
| Full-screen processing | `frame` uses pretransformed format 8, with two UV sets. Shadow blur and silhouette quads use 7. Preserve the distinction between `framewidth` and `frameheight` in `frame` and `frameWidth` and `frameHeight` in `cartographic`. The frame `viewport` carries x, y, width, height. The UI backdrop uses copy and blur passes. |
| Terrain | The surface uses format 10. The tessellator stores x, quantized elevation, z, and 1. Multiply the elevation by `HeightScale`, normally 1/128. Overlays also use 4. The map can name the stratum technique. Its string `usage` must be `composite` or the engine falls back to `TTerrain`. The string `normals` defaults to `TTerrainNormals`. |
| Mesh | D3D9 uses formats 14 or 15 for ordinary hardware batches. Geometry and per-instance data occupy separate streams. The instance includes transform, color, bone palette base, and material data. For palette skinning, `transPalette` and `rotPalette` hold up to 80 float4 entries each. Translation uses xyz and scale uses w. The rotation is a quaternion. |
| Particles | Format 19 supports instanced particles. Trails use 12 and beams can use 13. Combine a prefix with the selected blend suffix in the binding table. Reserve `_REFRACT` for particle buckets. The optional low-resolution path can add `_LR` after the suffix. A prefix by itself is not the final lookup. |
| Sky and water | Sky uses 3 for the dome and 20 or 21 for additional elements. Water uses 3 and the shoreline uses 0. Distinguish reflection and refraction targets, normal maps, and the sky cube. |
| Tactical and strategic views | The range cast uses 17. Vision volumes use 18 and boundary boxes use 1. The resulting masks feed `frame` passes. Cartographic terrain uses 10, its composite uses 7, and its decals use 22. Legacy decals default to `Decal`. Modern maps can name a different technique. |

### Mesh visibility

A valid material name can still leave every unit invisible. `MeshRenderer::Render` defaults the integer `renderStage` annotation to zero. For the ordinary viewport, a stage must intersect both the high group `0x30` and low group `0x0C` of the requested pass. `WRenViewport` requests `0x14` and `0x18` before water, then `0x24` and `0x28` afterward. A stage of `0x14` selects the first of these four passes. Adding bit 0 permits the depth path when a valid `depthTechnique` string is present. Unfiltered draws with flags 0 or 2 can therefore show a mesh that the ordinary scene omits.

A nonempty `cartographicTechnique` selects the strategic pass. The environment texture key `environment` defaults to `<default>`. The integer `parameter` defaults to 0 and indexes consecutive instance floats. Native fields 0 through 4 are the generic value, completion, health, lifetime, and auxiliary value. Stay within these fields. Exercise incomplete units, damaged units, transparent objects, and the same unit at both zoom levels.

Sources include `render/d3d/CD3DDeviceResources.cpp`, `render/d3d/CD3DEffectTechnique.cpp`, `render/d3d/ShaderVar.cpp`, `render/d3d/CD3DPrimBatcher.cpp`, `app/WRenViewport.cpp`, `mesh/MeshRenderer.cpp`, `mesh/Mesh.h`, `mesh/MeshBatch.cpp`, `mesh/HardwareMeshBatch.cpp`, `terrain/CWldTerrainRes.cpp`, `render/tess/CTesselator.cpp`, `particles/BeamRenderHelpers.cpp`, and the engine's `docs/RENDERER_BACKENDS.md`.

## Remaining work for an independent game layer

1. Supply independent pointer files and the visible UI elements for the selected route. Record the first requested path, provider, logical size, border, hotspot, and frame index in a private diagnostic build. Verify the unmodified executable separately. Require usable controls and correct clicks. A clean exit alone missed the distinction in the early trials.
2. Trace a fresh front end, profile creation, local skirmish, host and join screens, map chooser, seat controls, ready state, launch, a complete match, results, and return to the front end. Repeat with the supported skins, locales, scaling settings, and window sizes. Record failed probes as well as successful ones. If a script requests a layout module, record its virtual path and the fields and units consumed by the caller. The native interface cannot reconstruct script-defined layout tables or their numerical values.
3. Supply authored scenario, save, script, and terrain files for each advertised map. Test embedded previews and masks, sky, water, environmental textures, and actual world geometry. Internal names such as `_mappreview.dds` can label embedded bytes. A zero-size preview can trigger the missing-texture fallback. Verify selection, minimap, construction, orders, animation, destruction, fog, and replay visibility with the real renderer.
4. Separate sound and movies. `/nosound` skips the normal audio startup. D01 still opened `/movies/uef_load.sfd`. `/nomovie` makes `CMauiMovie::LoadFile` return false. It does not initialize a cursor or guarantee a script handles a missing movie. Test progression through loading without media. An audio-enabled profile requires its own coverage of `/sounds/SupCom.xgs`, wave banks, sound banks, localized paths and cue requests. See `audio/AudioEngine.cpp` and `ui/CMauiMovie.cpp`.
5. Run on a system without the reference installation. Compare actual file winners against the pinned packages, engine data, system dependencies, and replacement root. Reject any successful read from an old installation or cache. Verify simulation and network compatibility independently. D03 did not test checksums, results, lobby interaction, or a standalone content package.

Keep the private reference install, recordings, and diagnostic build separate from release files. The direct design assumes access to the external engine and FAF packages. A release manifest should identify each provider, version, provenance, applicable terms, and any permissions for distribution. An observation of local access supplies no evidence of permission to redistribute that content.
