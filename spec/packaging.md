# Check a Switchyard package

1. Review each new or changed file under `bin/`, `lua/`, `maps/`, `web/`, and `adapter/`.
   Inspect the generators before running them. Keep local installations, generated
   local adapters, builds, recordings, and logs outside the package.
2. Write a note in `spec/sources/` that identifies the author, the files, the
   inputs, and the checks. Reuse a note when the same work produced multiple files.
3. Compute each reviewed file's SHA-256 digest. For example, run
   `shasum -a 256 maps/switchyard/switchyard_save.lua`.
4. Edit [sources.json](sources.json) by hand. Use the exact repository path
   as the key. Set `sha256` to the lowercase digest and `source` to the
   note's path, such as `spec/sources/terrain.md`. Remove obsolete entries.
   A digest identifies bytes. You still need to check authorship.
5. Stage the reviewed paths, notes, and manifest. Run
   `python3 -IB tools/check_data.py` from the repository root.
   The checker compares the index with working files, checks for extra files
   in the runtime directories, and rebuilds both binary assets in memory.
   It executes `tools/mesh.py` and `tools/terrain.py`.
6. When preparing a distribution, export only the checked tree.
   For example, after committing, check the clean checkout again and run
   `git archive --format=tar -o ../switchyard.tar HEAD`. Keep local captures private.
