# L23 native integration

The [plan](README.md) and [isolation amendment](isolation.md) describe the operator's four-arm comparison. The engine revision is `3478e1617c8d20e97d5ec1789c58b70ebf759406`. All engine source references below are relative to its `src` directory. This experiment only produces separately linked offline diagnostics. None of the changes reach the ordinary player, normal replay reader, release source or L22 build.

## One change per comparison

| Pair | Native difference | Expected evidence and possible failure |
| --- | --- | --- |
| B to S | Replace only `moho/misc/StartupHelpers.cpp` in the L22 link. The private loader requires the same absent, absolute `empty.prefs` argument and creates the real default object without searching for a preference file. A save attempt terminates. | One memory-profile marker. Expect neither the shell lookup failure nor the missing installed preferences message. Preserve every other warning. Inspect state, check, registry and access equality independently before relying on this control. |
| S to R | Add the genuine D3D texture type, base sheet, factory and CPU data members. Replace `CPrefetchSet.cpp` with its normal logic plus one count marker after successfully traversing the requested texture list. | A marker means the named type resolved and the corresponding handles were appended. It cannot establish completion of asynchronous reads. A zero count is an empty list. No marker may mean the call was never reached. Check the original unknown-kind error, other newly exposed kinds, loader access and the later AI error. |
| R to RP | Add the desktop `GetPreference` binder and callback for the User Lua init set. One marker follows each lookup. | Confirm a real invocation before crediting the change. Other missing user functions, differences in game startup and continued AI failure remain results. This arm neither exports a preference setter nor runs the desktop user interface. |

### S and the exact default state

`headless/HeadlessMain.cpp` lines 742–747 selects the preference argument. The original `moho/misc/StartupHelpers.cpp` lines 3938–4021 obtain shell paths, append the argument as a filename and attempt fallback to the installed preferences. The private unit retains the original class at lines 1230–1559 and constructs it with line 3942. It uses the same empty-root reset at line 4013, standard version write and process ownership transfer at lines 4017–4020. Both filename fields must be empty. The selected object must return one for the standard version key. The storage is private to the process.

Startup code 70 means bad initial defaults. Code 71 identifies an unexpected preference argument. Code 72 identifies an attempted save. These conditions are terminal, with stderr preserved. No read of the desktop preference store or installed defaults is needed. Changing only the environment directories would leave the shell lookup in the ordinary implementation.

### R and the real prefetch path

`moho/app/IWinApp.cpp` lines 140–142 register reflected types and activate pending factories before the data path is installed. The ordinary desktop includes `moho/render/d3d/CD3DTextureResourceFactory.cpp`. Its startup registration names `d3d_textures` and the RTTI for `RD3DTextureResource`. Its preloader maps the file and hands the bytes to the loader. `moho/serialization/PrefetchHandleBase.cpp` lines 251–285 resolve the pending type on first use. The headless object set has the prefetch machinery and omits that factory and its two texture types.

The additional six units are the unchanged `ID3DTextureSheet.cpp`, `ID3DTextureSheetTypeInfo.cpp`, `RD3DTextureResourceTypeInfo.cpp` and `CD3DTextureResourceFactory.cpp`, plus two CPU subsets. The context subset retains the texture constructors, assignment and retained-byte code in `scfa/gal/ContextInterfaces.cpp` lines 192–280, 296–311 and 768–788. The resource subset keeps CPU creation and initialization in `moho/render/d3d/RD3DTextureResource.cpp`. At the first point requiring device access, lines 106–128, the private diagnostic reports an unsupported graphics request and terminates with status 73. It cannot produce a graphical texture.

The private diagnostics differ from the release DLL list in `cmake/HeadlessImports.cmake`. L22 authenticates the exact recording and initialization file through three Windows BCrypt imports. The first S link exposed this inherited difference. The diagnostic check requires the same three functions on each reader, `BCryptOpenAlgorithmProvider`, `BCryptHash` and `BCryptCloseAlgorithmProvider`. The separate probes have no BCrypt imports. All links require a subset of L22's DLLs and the release COM restrictions. Graphics, UI and audio libraries remain excluded.

`moho/serialization/CPrefetchSet.cpp` lines 80–118 still perform the original lookup, error handling, queue operation and handle ownership. The additional marker counts the handles for a resolved D3D list. `moho/resource/ResourceManager.cpp` lines 362–435 govern actual asynchronous preload work. A later `batch_textures` request would be a different dependency. Its desktop factory in `moho/render/textures/SBatchTextureDataFactory.cpp` calls the graphics device to decode data. No alias or equivalent entry is provided here.

### RP and the real user binding

`moho/sim/CWldSessionLoaderImpl.cpp` lines 124–140 create the session Lua state and run Core and User initializers before the session script at line 319. Headless already contains the underlying preference store. The client-only binder is in `moho/app/StartupClientHelpers.cpp`. The RP unit takes its help and error strings, state resolver and lines 877–943 for the actual binder, thunk and lookup. The same bootstrap call as the desktop registers this binder alone. It checks argument count and key type, locks the engine preference store, copies the looked-up Lua value into the caller's state and uses the optional second argument on a missing result. Other bindings and server-only helpers are absent. The invocation marker contains no key or result.

## Reproduction without private data

Prepare the trusted pinned [L22 build](../L22/reader-integration.md) and source directory before this step. Use a separate private directory for L23. Copy this diagnostic's sources into its `portable` directory. The following assume `faf-game`, `scfa-re`, `private22` and `private23` are siblings. Preserve engine line endings and the original private object receipt. The diagnostics use Windows x64 Release, the same compiler database and tools as L22 and Node 24.

```text
node private23/portable/deltas.test.mjs
node private23/portable/build.mjs faf-game/.build scfa-re private22/portable private22/build private23/build
node private23/portable/verify.mjs private22/portable private23/build private23/results
```

Each output directory is private. Start with fresh build and results directories. The builder verifies the L22 binary and object list, the public input files and tool digests. It reuses all four L22 reader objects and the original headless link order, with the precise additions above. Each tool runs separately, and the linker uses one thread. A capacity stop with code 75 runs no further tool. Resume with the same command only after memory becomes available. For a source correction use a fresh directory and retain failed diagnostics. Never rerun a blocked action under changed security settings.

The verification script reuses the exact L22 denial suite on unapproved synthetic files for each production diagnostic. Four separate probe executables replace only the reader entry point. They accept no arguments and have no route to the native replay startup. They examine the real factory registry, default preferences and getter availability. R and RP also update an empty texture list and create an eight-byte sentinel file in their fresh working directory. The ordinary factory must map those bytes and retain them in its CPU context. This tests mapping and ownership without decoding any image. RP calls the installed Lua global with a stored key and a missing key, each with the same fallback. The separate unsupported-device probe must terminate at 73. All private executable, source-copy, object, test-input, compiler and diagnostic files remain inside the work area.

## Separate operator-only test

The operator stages the chosen binary as `l22-reader.exe` in a new private directory and uses the exact [L22 procedure](../L22/reader-integration.md) with its own binary pin. This name preserves the strict command contract. Identify the arm by its verified executable hash. Keep all ordinary control failures and require unchanged stock identity checks before and after. No variant can admit another recording.

For each adjacent pair, `delta(a,b)` in `deltas.mjs` accepts objects containing `states` and `checks` as their exact text, and `registry` and `access` as private ordered arrays of row strings. Use null for unavailable files. Compare access rows using consistent operator-approved names for each trial's own root only. Preserve every operation, provider, duplicate, unexpected path and failed access. Row indices are zero-based. Changes in access order and changes in counts are separate observations. `markers(stderr)` counts the L23-specific stages. It does not classify ordinary engine output. Independently keep the unaltered logs and inspect the original faults, any new faults, termination, command evidence and outcomes. The pairwise comparison supplements the L22 checks against the original recording. It cannot replace any of them.
