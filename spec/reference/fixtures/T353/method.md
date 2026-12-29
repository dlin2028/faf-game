# T353 · Standalone map input preflight

Check the installed data boundary only. Use the [map index](../../map-index.md),
[resolution rules](../../dependencies.md), [provider](../../provider.md),
[map evidence limits](../../../changes/2026-12-24-map-rights.md) and
[acceptance criteria](../../../GOAL.md). Make no changes to installation,
launch, service or recordings.

1. Require a published edition pin. Use the existing complete installation
   verifier, exact engine and FAF revision, 191 runtime pins and exact
   generated init bytes. Record the effective root mounts in priority
   order, nine fixed FAF packages followed by content. The additional
   engine scope at `/scfa` does not supply `/maps`. Use no fallback.
2. Verify the frozen [index](../../maps.json) SHA-256, 54 exact IDs in
   order, all four path declarations per ID and suffix metadata. Keep the
   existing spelling including command case. Derive each independent
   field's four paths from its own versioned scenario path in the installed
   manifest. Retain the manifest order. Reject aliases, renamed IDs,
   incorrect source or owning ID, wrong case, substituted versions,
   traversal, ambiguous loose paths and undeclared map inputs. Do not use
   title, basename, size, slot count or similar layout to supply a field.
   The present loose provider declares its own fields through the installed
   scenario list. A stock name on an unregistered loose file is invalid.
   A future approved stock provider needs its own declaration of ownership.
   Require the 61 independent IDs and versioned paths in
   [atlas order](../../../atlas/fields.tsv). Cross-check the SHA-256 of
   each present companion against its corresponding field and role.
3. Match virtual names by converting separators to forward slashes and
   folding ASCII case after validating the expected absolute path and
   components. Keep normalized lookup keys separate from declarations.
   Verify package evidence by exact basename, bytes and digest against
   the runtime inputs. A screened count of zero map entries excludes that
   archive. A missing row or a positive aggregate leaves its effect on
   any particular path unknown. Never infer absence from a list of
   successful reads or from the unlinked 11-archive total in the index.
   Invalid or duplicate evidence fails validation. No archive parsing.
4. For each exact ID report scenario definition, binary terrain, save and
   script in that diagnostic order. Test each against all possible root
   providers. Report a path as present only with an identified provider
   and no unknown earlier mount. Distinguish loose presence from the
   effective result. Report absence only with complete negative evidence.
   Keep the first unresolved role, path and provider for ordinary selection
   and for replay entry where the recording can supply scenario metadata.
   These checks are an inventory, not a trace of native read order.
5. Count each class separately by field and path status. For a field
   containing a proven absence, the field is incomplete even if other
   roles are unknown. A field with no confirmed absence but an unknown
   role remains unresolved. Presence alone cannot prove loading, simulation
   parity, independent geometry or legal authorization.

Test with omitted package evidence, positive aggregate counts, wrong
digests, mount changes, path escapes, case aliases, renamed or colliding
owners and one missing independent companion. Preserve the original
manifest and earlier inventories. Publish counts and relative virtual
names only. The full program emits JSON to standard output. No host
paths belong in a successful report.

## Running the preflight

Use Node 24 on Windows x64. Set $kit to the installed directory. From
the project root run these commands. The table and summary are projections
of the same full report. No output file or game process is created.

~~~powershell
node --test tests/map-inputs.test.mjs
node tools/map-inputs.mjs sim-91 $kit
node tools/map-inputs.mjs sim-91 $kit --summary
node tools/map-inputs.mjs sim-91 $kit --fields
~~~

Exit 0 means all declared inputs resolved. Exit 1 means validation or
execution failed. Exit 2 means at least one required path is absent.
Exit 3 means only unresolved paths prevent a complete inventory. Each
input's provider is its winning mount if present, the final required
loose mount if absent, or the earliest unresolved mount if unknown.
The field table records the provider of each first blocker. A dash
means none. See the [archive method](packages.md) for screened counts.
