# Sim-31 independent reconstruction

Repeat the [limited input reconstruction](current.md) with the
[sim-31 changes](../forms/sim-31/edition.json). Read 34 brief files
and the independent assembler. Replace only the selected edition
and its changes file. The model description consists of the original
mesh and clip tables plus the sim-31 delta against that baseline.
Keep the generator, production outputs and expected identities
outside the reconstruction process. Enforce the same Node file
permissions. The assessor must hash each file in both trees.

Preserve sim-24 as the default and sim-30 as an explicit selection in
the [installation tool](desktop.mjs). Add a leading
`--edition sim-31` for its operations and the LAN tool. Select only
the reviewed, hard-coded edition pins. Require the path set to equal
the original 6,276-file ledger. Build a separate delta against sim-24,
referencing sim-31's own change file for every changed row. Preserve
the original external inputs unchanged. Require a new 6,467-file
installation identity, reject either earlier installation under the
new selection and reject the new one when selecting sim-24 or sim-30.

Use the [six measured designs](../changes/2026-12-26-launch-controls.md)
to check every difference from the earlier sim-30 reconstruction.
Verify all staged files and the finished installation, including the
ordinary engine and all nine packages. Compare the installed content
and runtime inputs with production. Keep the 14 additional files
for the production launcher outside this reconstruction. The old
installation receipts and earlier playable tests retain their own
edition identities.

## Measured result

The isolated Node 24.24.0 process started with the 34 listed inputs
and the assembler. Its file permission checks denied access to the
original installation, engine, FAF directory, production project and
production build. The assessor verified all 6,276 files in each tree,
including lengths and SHA-256 hashes. Both inventories total
2,664,079,949 bytes. The LF ledger has SHA-256
`0c146157483b9fb5c09da81671a32d7a9cf61e4429b4889dcf33fe4264ef4d2d`.

The [39 differences from sim-24](sim-31-changes.tsv) are all models.
Six files differ from sim-30. The 266 motion files, 1,037 map files,
3,535 other images, one blueprint and the mount script retain their
previous identities. The change table has SHA-256
`9356455071999d939119c392270ad604b27882ed7093c6f02c6c4d6b15dd8440`.

The separate installer accepted all 191 external inputs, rechecked
the installation and returned 61 scenarios. The resulting 6,467
files occupy 3,463,870,282 bytes before the manifest. Its SHA-256 is
`ec18a944ed557454f5b4c589e00d1e7c9ef07fa31bc0ddb9cdd6841966da8b46`.
Each of the four checks with exchanged editions failed at the correct
model. The first difference from sim-24 was UAA0203. The first
difference from sim-30 was UEA0001.

From the repository root, after the full [reconstruction](current.md#input-boundary)
and before any game, run the following commands with the rebuilt
directory and the two authorized runtime roots.

```powershell
node spec/reproduction/desktop.mjs --edition sim-31 install ../exercise/results/tree ../scfa-re/build/clang-x64-release/src ../faf/gamedata ../exercise/standalone
node spec/reproduction/desktop.mjs --edition sim-31 check ../exercise/standalone
node spec/reproduction/desktop.mjs --edition sim-31 list ../exercise/standalone
```

For a local game, use the same leading selector with the [desktop](bootstrap.md)
or [LAN](lan.md) procedure. These results verify reconstruction and
installation. The [combined recording tests](../reference/fixtures/T80/findings.md)
used the production build.
