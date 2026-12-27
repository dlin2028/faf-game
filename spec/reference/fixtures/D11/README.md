# D11 · Positive reads on the installed desktop

This is the screened supplement from [T93](../T93/README.md). It
does not replace [D10](../D10/README.md). A capture number identifies
one diagnostic run. The menu numbers are repeats on the same seat.

## Inputs and procedure

Start from the ordered [texture inventory](../../texture-dimensions.tsv)
followed by D04 through D10. Apply their promotions before their new
rows. Keep 3,535 unique names with 1,680 loads and 1,855 existence
checks. Normalize virtual paths to lowercase ASCII with one leading
slash and forward slashes. Check for conflicting physical providers.
Discard failed requests and list operations. Match successful rows
by exact provider and full name without guessing adjacent variants.

1. [captures.tsv](captures.tsv) gives the run number, role and
   recording if any. Seats 1 and 2 bind to L27's second game's host
   and first game's guest respectively. Seats 3 through 5 use North
   without a recording. `trace_rows` covers the observer's full
   trace. `trace_positive` counts its mappings, reads and opens.
   `warnings` counts application warnings. The two final SHA-256
   columns identify private evidence and cannot reconstruct it.
2. Limit `operations`, `paths` and `data_paths` to successful DDS
   accesses in the original game archives. These count operations,
   distinct virtual paths and distinct virtual paths with at least
   one mapping, read or open. A stat alone is insufficient. Do not
   bring retained packages, local caches or failed lookups into
   this delta.
3. [measurements.tsv](measurements.tsv) records only paths absent
   from the preceding inventory or newly reached for data after
   an existence-only role. Group by seat and path. Keep four
   operation counts. The matching archive basename is the first
   path segment with `.scd` appended. Compare each seat with the
   same D10 endpoint. Do not incrementally remove earlier hits.
   `delta_paths` must equal these grouped rows per seat, in order
   9, 8, 10, 10, 10. The 47 rows have 21 unique file identities.
4. Require the same eight common replay paths across the two
   recordings and one additional ground mark on the first. The
   icon has two stats and one read. Every other replay delta
   has one stat and one mapping. Each menu has the same nine
   shared paths and one background, two stats and one mapping
   per file. The three background numbers are 05, 02, 04.
   Compare the five detail paths, ground mark and ten common
   skin substitutions with [L30](../L30/textures.tsv). Require
   exact suffixes after substituting the measured common skin.
   Never admit a path on the basis of an L30 warning alone.
5. For a new name retain only the dimensions, effective mip
   count and encoding allowed by D07. The [new table](textures-extra.tsv)
   contains 19 positive loads. Apply [the two promotions](textures-promotions.tsv)
   only on seats 1 and 2, retaining the prior source, header and
   image bytes. The host energy alert remains outside the inventory.
   Freeze the four tables in the order captures, measurements,
   textures-extra, textures-promotions. For each make a pair of
   basename without extension and UTF-8 contents with CRLF changed
   to LF. Hash the compact JSON array of pairs with SHA-256.

## Acceptance

The resulting non-map inventory must have 5,257 generated entries
and 656 retained ones. The 3,554 DDS entries comprise 1,701 loads
and 1,853 existence-only files. All model, animation and map rules
remain unchanged. A later edition can add the new images only as
independently designed artwork. Require a standalone reconstruction
and an unchanged production predecessor. Reject wrong identities,
a conflicting seat or provider, unsupported dimensions, duplicate
rows, missing evidence and altered old bytes. Check the [drawing
instructions](../../../paint/d11/TIDEWATCH.md) and
[extension](../../../paint/d11/TIDEWATCH-ADDENDUM.md) for the
independent design and decoding criteria.

Both the analyst's traces and the original game files stay private.
A portable test can check consistency and compare a known digest.
It cannot certify which program ran or prove that an operation was
necessary. Retest those questions on actual isolated readers.

The normalized four-table digest is
`8fab97aedcb9ed5c300badb769100916b785eb443f767e753cfd922e388bccb8`.
The project keeps the [drawing module](../../../paint/d11/tidewatch.mjs)
in a separate directory. Its three sibling imports point to
`../art/` instead of the design's co-located layout. No formulas
changed. The addendum takes precedence on the number of rows.
