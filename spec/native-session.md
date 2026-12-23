# Headless session support

The private driver uses the same session setup for live games and replay. Build it from the project root against a completed single-configuration Ninja build with `SCFA_HEADLESS_LIVE=ON` and `compile_commands.json`.

```sh
python3 tools/build.py --build ../scfa-re/build/local-live
python3 -B tests/native_session.py
```

The test uses standalone Switchyard as a small fixture. It checks two live peers, both recordings, the external map read and agreement on every digest from beat zero through game over. It probes session preferences, voice support, mod export and texture prefetch. It also checks that invalid map mounts fail. This test does not measure High Plain battle compatibility.

## External map

For High Plain, pass `--extra-map /absolute/path/to/highplain` to each live and replay command. The driver mounts this directory at `/maps/highplain` through the engine's virtual filesystem. Use the same original map on both machines. Keep the installation's original `/init` argument on West.

The optional argument names one directory with one top-level `*_scenario.lua`. The directory's physical basename determines the mount name. The driver rejects a conflicting mount, a nested scenario or a symlink inside the tree. It adds no other mount. Without this argument the original search path applies.

## Headless behavior

- The engine exports the session's actual active mods, categories and blueprints before running `SessionInit.lua`. Keeping this session copy uses additional memory. The simulation still obtains its own rules through the engine.
- The user Lua state can read native preferences. A missing key returns the supplied fallback or nil. `HasLocalizedVO` checks the mounted voice directory. `AudioSetLanguage` has no effect without a sound manager.
- The native prefetch reader skips `d3d_textures` and `batch_textures` only when their renderer loaders are absent. Other groups retain native behavior, including errors for unknown names.
- The build compiles local wrappers around the headless entry point, live driver and prefetch reader. Only the private link uses these objects. The engine sources, original build outputs, game scripts and checksum reporting stay unchanged. Keep the executable, recordings and traces private.
