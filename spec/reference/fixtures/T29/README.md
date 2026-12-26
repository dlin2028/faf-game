# T29 · Do the tree models account for the remaining starts?

After the [carrier](../T24/README.md) and [construction](../T22/stock/README.md)
changes, 35 of 54 short starts still differ. The first differing
beats coincide with prop changes in [T20](../T20/view1.tsv). This is
a hypothesis about simulation inputs, not a finding about terrain.

Check every T02 recording up to beat 75. On the private reference
profile, overlay only the generated files on this list, for that test.

1. Select the T08 parent model paths with data access in T02.
2. For those parents, replace the child blueprint suffix `_prop.bp`
   with `_lod0.scm` and keep only the paths with a recorded data
   operation. Deduplicate. If neither set was read, use an empty mount.
3. Pin sim-9 manifest and substituted files. Use unfocused state and
   army 1 packet headers and ordered entry hashes. Require a matching
   registry, recording, map operation and exact override reads. Compare
   every beat and scheduled check with the original reference and the
   independent complete sim-9 run. Compare the view with the reference.
   Label the first changed entry types. Retain discrepancies and
   distinguish an empty set from a positive test of loaded models.
4. Use the converse as a separate control. Take sim-9 as the provider
   and remove its generated parent and child models from a private
   staging copy only. Resolve only the previously observed missing
   paths via the ordinary reference mount. Check access to each path
   and preserve the same simulation identity. Do not copy or examine
   any reference model. If that isolation cannot be demonstrated, say
   so. Do not include the private profile in a standalone build.

The aim is to test causal sufficiency and the effect of the remaining
assets. No stock model or world layout measurement, spatial recovery,
digest matching by search, replay change or package mutation. The
[interaction trials](../T28/README.md) use synthetic scenes for actions
that can change the course of play.
