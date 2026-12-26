# Independent rendering and file verification

Keep the complete sim-22 manifest as the reference for this handoff. It predates the separation of artwork from renderer. Its SHA-256 is `05464c94879adddf289f1d8f2e609f492b4ef8c6b108e2b3db386570c8f019b3`. The artwork comes exclusively from the provider's own panel, symbol, material, terrain, particle and illustration designs. The path, dimensions, format and demand facts come from the screened observations. The reference here is this project's build, never a commercial image.

## Preserve the inventory

Export the DDS rows from the table compiler, compare with the generator inventory and count every requested path exactly once. Use the effective level count. The expected table has seven tab-separated columns in the order path, role, w, h, levels, format and source, with a single header row and a final LF. Preserve spaces in paths. An earlier presence-only entry can have a later load. Neither the spelling of the path nor the art instructions should change as a side effect.

## Split artwork from rendering

Keep a single normative copy of the **designs** under `art/`. They include coordinate lists and synchronous programmatic color definitions. Bind the caller's surface class explicitly through the draw call. The design modules may import only one another. Do not read or encode an image there. No file, network or native API is available to this step. Preserve the public interface and field identifiers used by the provider. No change to a generated texture is expected. Check file length, digest and path for every baseline texture after the move.

## Independent check

Supply the text, inventory and original art programs to a fresh implementer without this project's renderer, compressor, hashes, output, private fixtures, engine or game. Implement the raster and writer independently from the written rules. Test synthetic boundary cases and all six formats. Produce a UTF-8 TSV with columns `path`, `bytes`, `sha256` in ascending ASCII path order. Use decimal lengths and lower-case 64-digit SHA-256 of the complete raw file. Require exactly one row per virtual path and a final LF. Each surface and output can be discarded after its checksum.

Compare the submitted ledger with the pinned installation by adding the literal prefix `content` before each leading slash. Preserve the first outcome and every change required to resolve a difference. Reject a lost or reordered path, wrong length, wrong digest, alternate table or mismatch in the rendering tests. No stock file or pixel comparison is involved. Success means the new authored textures can be reproduced from these inputs. It cannot demonstrate FAF 3840 equivalence, visual identity with the original, distribution permission or simulation compatibility.
